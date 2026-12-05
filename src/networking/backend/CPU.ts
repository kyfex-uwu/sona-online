import Game, {GameMiscDataStrings} from "../../Game.js";
import {
    CardAction,
    ClarificationJustification,
    type Event,
    PassAction,
    S2CPerchanceEvent,
    C2SStartRequestEvent,
    C2SStartTurnAction,
    S2CDrawAction,
    C2SPlaceAction,
    S2CClarifyCardEvent,
    C2SDrawAction,
    C2SScareAction
} from "../Events.js"
import {BeforeGameState, TurnState} from "../../GameStates.js";
import cards, {specialCards} from "../../Cards.js";
import Card, {getVictim} from "../../Card.js";
import {
    type BROY_WEASLA_INCREASE,
    CardActionOptions, type COWGIRL_COYOTE_INCREASE,
    type FOXY_MAGICIAN_GUESS,
} from "../CardActionOption.js";
import type {Level} from "../../CardData.js";
import {EventWaiter, externalPromise, levelOr, randFrom, shuffled, Side, Stat, WaitChain} from "../../consts.js";
import {type Client, parseEvent} from "./BackendServer.js";

export function canBeat(attacker:Card, attacked:Card){
    if( (attacker.stat(Stat.RED) ?? -1) >= (attacked.stat(getVictim(Stat.RED)) ?? Infinity) ) return Stat.RED;
    if( (attacker.stat(Stat.BLUE) ?? -1) >= (attacked.stat(getVictim(Stat.BLUE)) ?? Infinity) ) return Stat.BLUE;
    if( (attacker.stat(Stat.YELLOW) ?? -1) >= (attacked.stat(getVictim(Stat.YELLOW)) ?? Infinity) ) return Stat.YELLOW;

    return false;
}
export function calcStrength(attacker:Card, victims:Card[]){
    return victims.map(v=>canBeat(attacker, v)!==false).reduce((a,c)=>c?a+1:a,0);
}
export function calcWeakness(attacked:Card, attackers:Card[]){
    return attackers.map(v=>canBeat(v, attacked)!==false).reduce((a,c)=>c?a+1:a,0);
}

export default class CPU implements Client{
    public game:Game=undefined!;
    public readonly generatedDeck:string[];
    public readonly waitForEventer = new EventWaiter();
    public readonly actionDebouncer = new WaitChain();

    constructor() {
        const deck = [cards["og-029"]!, randFrom(Object.values(cards).filter(card=>!specialCards.has(card.name) && card.level === 1))!];
        while(deck.length<20){
            deck.push(randFrom(Object.values(cards).filter(card=>!specialCards.has(card.name) && !deck.includes(card)))!);
        }

        this.generatedDeck = deck.map(card=>card.name);
    }

    private sentStartRequest=false;
    send(event:Event<any>){
        console.log("cpu received: "+event.serialize());
        if(!this.waitForEventer.process(event)) return;

        if(event instanceof S2CDrawAction){
            if(!this.sentStartRequest &&
                this.game.state instanceof BeforeGameState &&
                this.game.handB.length===3) {

                const toStart = this.game.handB.filter(card => card.cardData.level === 1)
                    .map(card => [card, Math.min(card.stat(Stat.RED) ?? Infinity, card.stat(Stat.BLUE) ?? Infinity, card.stat(Stat.YELLOW) ?? Infinity)] satisfies [Card, number])
                    .sort((c1, c2) => c2[1] - c1[1])[0]![0];
                this.toServer(new C2SPlaceAction({
                    cardId: toStart.id,
                    position: 2,
                }));
                this.toServer(new C2SStartRequestEvent({
                    which: "nopref"
                }));
                this.sentStartRequest=true;
            }
        }else if(event instanceof CardAction){
            //
            // switch(event.data.actionName){
            //     case CardActionOptions.DCW_GUESS:{
            //         const guesses = shuffled([1,2,3] as Level[]);
            //         guesses.splice(Math.floor(Math.random()*guesses.length),1);
            //
            //         this.toServer(new CardAction({
            //             actionName: CardActionOptions.DCW_GUESS,
            //             cardData: guesses[0]!
            //         }));
            //
            //         let finished=false;
            //         this.waitForEventer.waitFor(event=>event instanceof S2CClarifyCardEvent && event.data.justification === ClarificationJustification.DCW,
            //             ()=>{
            //                 finished=true;
            //                 return true;
            //             });
            //         this.waitForEventer.waitFor(event=>event instanceof CardAction && event.data.actionName === CardActionOptions.DCW_GUESS,
            //             ()=>{
            //                 if(!finished) {
            //                     this.toServer(new CardAction({
            //                         actionName: CardActionOptions.DCW_GUESS,
            //                         cardData: guesses[1]!
            //                     }));
            //                     this.waitForEventer.waitFor(event => event instanceof CardAction && event.data.actionName === CardActionOptions.DCW_GUESS,
            //                         () => false);
            //                 }
            //                 return false;
            //             });
            //     }break;
            //     case CardActionOptions.FOXY_MAGICIAN_GUESS:{
            //         if((event.data.cardData as FOXY_MAGICIAN_GUESS) === undefined) {
            //             this.toServer(new CardAction({
            //                 actionName: CardActionOptions.FOXY_MAGICIAN_GUESS,
            //                 cardData: randFrom([1, 2, 3] as Level[])!
            //             }));
            //             // this.waitForEventer.waitFor(event => event instanceof CardAction && event.data.actionName === CardActionOptions.FOXY_MAGICIAN_GUESS,
            //             //     () => false);
            //         }
            //     }break;
            //     case CardActionOptions.LITTLEBOSS_IMMUNITY:{
            //         this.toServer(new CardAction({
            //             actionName:CardActionOptions.LITTLEBOSS_IMMUNITY,
            //             cardData:true
            //         }));
            //     }break;
            //     case CardActionOptions.COWGIRL_COYOTE_INCREASE:{
            //         const data = (event.data.cardData as COWGIRL_COYOTE_INCREASE).data;
            //         if(data)
            //             this.toServer(new CardAction({
            //                 actionName:CardActionOptions.COWGIRL_COYOTE_INCREASE,
            //                 cardData:{data:{
            //                     stat:getVictim(data.stat),
            //                     pos:data.pos
            //                 }}
            //             }));
            //     }break;
            //     case CardActionOptions.BROY_WEASLA_INCREASE:{
            //         const data = (event.data.cardData as BROY_WEASLA_INCREASE).data;
            //         if(data)
            //             this.toServer(new CardAction({
            //                 actionName:CardActionOptions.BROY_WEASLA_INCREASE,
            //                 cardData:{data:{
            //                     stat:data.stat,
            //                     pos:data.pos
            //                 }}
            //             }));
            //     }break;
            //     case CardActionOptions.NOBLE_RETARGET_REQUEST:{
            //         this.toServer(new CardAction({
            //             actionName: CardActionOptions.NOBLE_SHOULD_RETARGET,
            //             cardData: true,
            //         }));
            //     }break;
            // }
            //
        }
    }
    private readonly sendQueue:Event<any>[] = [];
    queueSend(event:Event<any>){
        this.sendQueue.push(event);
    }
    flushQueue(){
        while(this.sendQueue.length>0){
            this.send(this.sendQueue.shift()!);
        }
    }

    toServer(event:Event<any>, data:{callback?: (e: Event<any>) => (void | boolean), waitForConfirm?:boolean }={}){
        event.sender = this;

        let waitForConfirm = externalPromise();
        if(data.waitForConfirm ?? true)
            this.actionDebouncer.run(async ()=> {
                await waitForConfirm;
            });
        else waitForConfirm.resolve();
        const waitFor = ()=>{
            this.waitForEventer.waitFor(e=>e.id === event.id, (e)=> {
                const toReturn = data.callback ? (data.callback(e) ?? true) : true;
                if(!(e instanceof S2CPerchanceEvent)) waitForConfirm.resolve();
                else waitFor();
                return toReturn;
            });
        }
        waitFor();

        console.log("cpu sent: "+event.serialize());
        parseEvent(event);
    }

    async takeAction(){
        await this.actionDebouncer.end();

        if(!this.game || this.game.getMiscData(GameMiscDataStrings.FROZEN)?.isFrozen) {
            return false;
        }//do i need to wait for cpu waiter? probably

        if(!(
            this.game.state instanceof TurnState &&
            this.game.state.turn === Side.B)) {
            return false;
        }
        if(!this.game.state.drawnToStart){
            console.log("draw to start")
            if(this.game.handB.length>=5) this.toServer(new C2SStartTurnAction({}));
            else this.toServer(new C2SDrawAction({}));
            return true;
        }

        const fieldCards = this.game.fieldsB.filter(card=>card !== undefined);
        if(fieldCards.length<2){
            if(this.game.handB.length === 0 && this.game.state.actionsLeft>0){
                console.log("draw")
                this.toServer(new C2SDrawAction({}));
                return true;
            }else {
                const topLevel = Math.max(0, ...fieldCards.map(card => levelOr(card!.cardData.level,0))) + 1;
                let picked = this.game.handB.filter(card => levelOr(card.cardData.level,0) <= topLevel)
                    .sort((c1, c2) => levelOr(c2.cardData.level,0) - levelOr(c1.cardData.level,0))
                    .filter((card, _, valid) => card.cardData.level === valid[0]!.cardData.level);
                if(this.game.state.actionsLeft===0)
                    picked=picked.filter(card=>card.isAlwaysFree());
                if(picked.length>0) {
                    console.log("place")
                    this.toServer(new C2SPlaceAction({
                        cardId: randFrom(picked)!.id,
                        position: randFrom(this.game.fieldsB.map((card, i) => [card, i] satisfies [Card | undefined, number])
                            .filter(data => data[0] === undefined)
                            .map(data => data[1] + 1) as (1 | 2 | 3)[])!
                    }));
                    return true;
                }
            }
        }

        if(this.game.state.actionsLeft>0 && !this.game.getMiscData(GameMiscDataStrings.IS_FIRST_TURN)) {
            const danger = this.game.fieldsA.map((attacker, i) =>
                [attacker, i, attacker === undefined ? 0 : calcStrength(attacker, this.game.fieldsB
                    .filter(v => v !== undefined))] satisfies [Card | undefined, number, number])
                .sort((a, b) => b[2] - a[2])
                .filter((attacked) => attacked[0] === undefined ? false :
                    calcWeakness(attacked[0], this.game.fieldsB.filter(v=>v!==undefined).filter(v=>!v?.hasAttacked))>0);
            if (danger[0]?.[0] !== undefined) {
                for(let i=0;i<3;i++){
                    const maybeAttacker = this.game.fieldsB[i];
                    if(maybeAttacker!==undefined && !maybeAttacker.hasAttacked){
                        const beatsStat=canBeat(maybeAttacker, danger[0][0]);
                        if(beatsStat!==false) {
                            console.trace("scare")
                            this.toServer(new C2SScareAction({
                                scarerPos: [i + 1 as 1 | 2 | 3, Side.B],
                                scaredPos: [danger[0][1] + 1 as 1 | 2 | 3, Side.A],
                                attackingWith: beatsStat,
                            }));
                            return true;
                        }
                    }
                }
            }
        }

        console.log("end turn")
        this.toServer(new PassAction({}));
        return false;
    }
}