import CardData, {CardTriggerType, ScareEffectOwner} from "../../CardData.js";
import cards from "../../Cards.js";
import {
    Abstract2SScareAction,
    C2SClarifyCardEvent,
    CardAction,
    ClarificationJustification,
    multiClarifyFactory,
    S2CClarifyCardEvent
} from "../Events.js";
import {type CardActionOption, CardActionOptions} from "../CardActionOption.js";
import {draw, sendToGame} from "./BackendGameServer.js";
import {Side, sideTernary, Stat, wrap} from "../../consts.js";
import Game, {GameMiscDataStrings} from "../../Game.js";
import {other} from "../../GameElement.js";
import Card, {CardMiscDataStrings} from "../../Card.js";
import {TurnState} from "../../GameStates.js";
import {verifyFieldCard} from "./BackendProcessCardAction.js";

export function loadBackendWrappers(){}
//
// enum State{
//     REQUIRED_VALID,
//     EITHER,
//     REQUIRED_INVALID
// }
// function customAllowWhen(card:CardData,action:CardActionOption<any>,data:{
//     turnState:State,
//     yourTurn:State,
//     drawnToStart:State,
//     free:boolean,
// }){
//     data.turnState = data.turnState ?? State.REQUIRED_VALID;
//     data.drawnToStart = data.drawnToStart ?? State.REQUIRED_VALID;
//     data.free = data.free ?? false;
//
//     wrap(card, CardTriggerType.CARD_ACTION_CAN_HAPPEN, (_orig, {self, game, event})=>{
//         if(event.data.actionName === action){
//             if (!(game.state instanceof TurnState))
//                 return data.turnState !== State.REQUIRED_VALID;
//             if(game.state.turn !== self.side)
//                 return data.yourTurn !== State.REQUIRED_VALID;
//             if(data.drawnToStart !== State.EITHER)
//                 return data.drawnToStart === (game.state.drawnToStart ? State.REQUIRED_VALID : State.REQUIRED_INVALID);
//             if(!(game.state.actionsLeft>0)) return data.free!;
//             return true;
//         }
//     })
// }
//
export function globalCustomAllowWhen(event:CardAction<any>, game:Game):boolean|undefined{
    // let actor:Card|undefined;
    // switch(event.data.actionName){
    //     case CardActionOptions.DCW_GUESS:
    //     case CardActionOptions.FOXY_MAGICIAN_GUESS:
    //         return true;
    //     case CardActionOptions.COWGIRL_COYOTE_INCREASE:
    //         actor = verifyFieldCard(event, game, "og-035");
    //         break;
    //     case CardActionOptions.NOBLE_SHOULD_RETARGET:
    //         actor = verifyFieldCard(event, game, "og-020");
    //         break;
    //     case CardActionOptions.BROWNIE_DRAW:
    //         actor = verifyFieldCard(event, game, "og-005");
    //         break;
    // }
    // if(actor) return actor.callAction(CardTriggerType.CARD_ACTION_CAN_HAPPEN, {self:actor, game, event})===true;
    return undefined;
}
//
// wrap(cards["og-005"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.BROWNIE_DRAW);
// });
// customAllowWhen(cards["og-005"]!, CardActionOptions.BROWNIE_DRAW, {
//     turnState:State.EITHER,
//     yourTurn:State.EITHER,
//     drawnToStart:State.EITHER,
//     free:true
// });
// wrap(cards["og-009"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(sideTernary(self.side, game.fieldsB, game.fieldsB)
//         .filter(card=>card !== undefined)
//         .filter(card=>(card?.stat(Stat.RED)??Infinity)<2 ||
//             (card?.stat(Stat.BLUE)??Infinity)<2 ||
//             (card?.stat(Stat.YELLOW)??Infinity)<2).length<2)
//         return;
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.GREMLIN_SCARE);
// });
// customAllowWhen(cards["og-009"]!, CardActionOptions.GREMLIN_SCARE, {
//     turnState:State.EITHER,
//     yourTurn:State.EITHER,
//     drawnToStart:State.EITHER,
//     free:true
// })
// wrap(cards["og-015"]!, CardTriggerType.SCARE_INTERRUPT_EFFECT_TYPE, (orig, {self, scared, scarer, stat, game, event})=>{
//     return ScareEffectOwner.INTRINSIC;
// });
// wrap(cards["og-015"]!, CardTriggerType.INTERRUPT_SCARE, (orig,
//                                                          {self, scared, scarer, stat, game, origEvent, next, result})=>{
//     if(orig) orig({self, scared, scarer, stat, game, origEvent, next, result});
//
//     if(self!==scared) return;
//
//     if(self.getMiscData(CardMiscDataStrings.LITTLEBOSS_IMMUNE) === undefined) {
//         game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.LITTLEBOSS_IMMUNITY);
//         self.setMiscData(CardMiscDataStrings.PAUSED_SCARE, [result, (data)=>{
//             if(self.getMiscData(CardMiscDataStrings.LITTLEBOSS_IMMUNE))
//                 data.runaway=false;
//             next(data);
//         }]);
//
//         game.player(self.side)?.queueSend(new CardAction({
//             actionName:CardActionOptions.LITTLEBOSS_IMMUNITY,
//             cardData:false
//         }));
//
//         game.freeze((event)=>
//             event.sender === game.player(self.side) &&
//             event instanceof CardAction);
//         return true;
//     }
// });
// wrap(cards["og-015"]!, CardTriggerType.AFTER_SCARE_ATTEMPT, (orig, {self, scared, scarer, stat, game})=>{
//     if(orig) orig({self, scared, scarer, stat, game});
//     if(scared === self)//todo: just recheck this whole thing ngl
//         self.setMiscData(CardMiscDataStrings.LITTLEBOSS_IMMUNE, false);
// });
// wrap(cards["og-020"]!, CardTriggerType.SCARE_INTERRUPT_EFFECT_TYPE, (orig, {self, scared, scarer, stat, game, event})=>{
//     return ScareEffectOwner.SCARED_TO_SCARER;
// });
// wrap(cards["og-020"]!, CardTriggerType.INTERRUPT_SCARE, (orig,
//                                                          {self, scared, scarer, stat, game, origEvent, next, result})=>{
//     if(orig) orig({self, scared, scarer, stat, game, origEvent, next, result});
//
//     if(sideTernary(self.side, game.fieldsA, game.fieldsB).find(card=>card?.id === self.id) === undefined ||
//         self.side === scarer.side || self === scared)
//         return;
//
//     self.setMiscData(CardMiscDataStrings.NOBLE_ORIG_SCARE, origEvent);
//     self.setMiscData(CardMiscDataStrings.PAUSED_SCARE, [result, next]);
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.NOBLE_SHOULD_RETARGET);
//     game.player(self.side)?.queueSend(new CardAction({
//         actionName:CardActionOptions.NOBLE_RETARGET_REQUEST,
//         cardData:{
//             scared:scared.getCardPos()!,
//             scarer:scarer.getCardPos()!,
//             stat
//         }
//     }));
//     game.freeze(event=>
//         event instanceof CardAction &&
//         event.sender === game.player(self.side) &&
//         event.data.actionName === CardActionOptions.NOBLE_SHOULD_RETARGET);
//     return true;
// });
// customAllowWhen(cards["og-020"]!, CardActionOptions.NOBLE_SHOULD_RETARGET, {
//     turnState:State.REQUIRED_VALID,
//     yourTurn:State.REQUIRED_INVALID,
//     drawnToStart:State.EITHER,
//     free:true,
// })
// wrap(cards["og-022"]!, CardTriggerType.ON_RUNAWAY, (orig, {self, scarer, toRunaway, stat, game})=>{
//     if(orig) orig({self, scarer, toRunaway: toRunaway, stat, game});
//
//     if(toRunaway === self) draw(game, undefined, self.side, false, game.player(self.side));//todo: this should be a card action i think. just for organization
// });
// wrap(cards["og-024"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//
//     draw(game, undefined, self.side, false, game.player(self.side));//todo: this should be a card action i think. just for organization
// });
// wrap(cards["og-025"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//
//     const card = sideTernary(self.side, game.deckA, game.deckB).shift();
//     if(card !== undefined){
//         sideTernary(self.side, game.handA, game.handB).push(card);
//         // sendToGame(new CardAction({
//         //     actionName:CardActionOptions.LUPINE_DRAW,
//         //     cardData:self.side,
//         // }), game, true, game.player(self.side));
//         game.player(self.side)?.queueSend(new S2CClarifyCardEvent({
//             id:card.id,
//             cardDataName:card.cardData.name
//         }));
//     }
// });
// wrap(cards["og-027"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//     game.player(self.side)?.queueSend(multiClarifyFactory(sideTernary(self.side, game.deckA, game.deckB),
//         ClarificationJustification.YASHI));
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.YASHI_REORDER);
// });
// customAllowWhen(cards["og-027"]!, CardActionOptions.YASHI_REORDER, {
//     turnState:State.EITHER,
//     yourTurn:State.EITHER,
//     drawnToStart:State.EITHER,
//     free:true
// });
// wrap(cards["og-029"]!, CardTriggerType.SCARE_INTERRUPT_EFFECT_TYPE, (orig, {self, scared, scarer, stat, game, event})=>{
//     return ScareEffectOwner.SCARER_ONLY;
// });
// wrap(cards["og-029"]!, CardTriggerType.INTERRUPT_SCARE, (orig,
//                                                          {self, scared, scarer, stat, game, origEvent, next, result})=>{
//     if(orig) orig({self, scared, scarer, stat, game, origEvent, next, result});
//
//     if(sideTernary(self.side, game.fieldsA, game.fieldsB).find(card=>card?.id === self.id) === undefined)
//         return;
//
//     if(!(game.state instanceof TurnState && //is a turn
//         game.state.turn === self.side && // is your turn
//         !sideTernary(self.side, game.fieldsA, game.fieldsB).some(card=>card?.hasAttacked) && //first scare attempt
//         stat !== "card"//we can actually defend against this
//     ))
//         return;
//
//     self.setMiscData(CardMiscDataStrings.PAUSED_SCARE, [result, next]);
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.BROY_WEASLA_INCREASE);
//     game.freeze(event=>
//         event instanceof CardAction &&
//         event.data.actionName === CardActionOptions.BROY_WEASLA_INCREASE &&
//         event.sender === game.player(self.side));
//     game.player(self.side)?.queueSend(new CardAction({
//         actionName:CardActionOptions.BROY_WEASLA_INCREASE,
//         cardData:{data:{
//             stat,
//             pos:origEvent.data.scarerPos,
//             otherPos:origEvent.data.scaredPos,
//         }}
//     }));
//
//     return true;
// });
// wrap(cards["og-029"]!, CardTriggerType.ON_RUNAWAY, (orig, {self, scarer, toRunaway, stat, game})=>{
//     if(orig) orig({self, toRunaway: toRunaway, scarer, stat, game});
//
//     const target = self.getMiscData(CardMiscDataStrings.BROY_WEASLA_TARGET);
//     if(target === undefined) return;
//
//     delete target.getMiscData(CardMiscDataStrings.TEMP_STAT_UPGRADES)![self.cardData.name+self.cardData.id];
//     self.setMiscData(CardMiscDataStrings.BROY_WEASLA_TARGET,undefined);
// });
// wrap(cards["og-030"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//
//     for(const side of [Side.A, Side.B])
//         for (let i = sideTernary(side, game.handA, game.handB).length; i < 5; i++)
//             draw(game, undefined, side, false, game.player(side));
// });
// wrap(cards["og-031"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.FOXY_MAGICIAN_PICK);
//     game.freeze(event=>
//         (event instanceof CardAction &&
//             event.data.actionName === CardActionOptions.FOXY_MAGICIAN_GUESS &&
//             event.sender === game.player(other(self.side))) ||
//         (event instanceof CardAction &&
//             event.data.actionName === CardActionOptions.FOXY_MAGICIAN_PICK &&
//             event.sender === game.player(self.side)) ||
//         (event instanceof C2SClarifyCardEvent &&
//             event.data.justification === ClarificationJustification.FOXY_MAGICIAN &&
//             event.sender === game.player(self.side)));
//
//     game.player(self.side)?.queueSend(multiClarifyFactory(
//         sideTernary(self.side, game.deckA, game.deckB),
//         ClarificationJustification.FOXY_MAGICIAN));
// });
// customAllowWhen(cards["og-031"]!, CardActionOptions.FOXY_MAGICIAN_PICK, {
//     turnState:State.EITHER,
//     yourTurn:State.EITHER,
//     drawnToStart:State.EITHER,
//     free:true
// })
// wrap(cards["og-032"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.DCW_PICK);
//     game.freeze(event=>
//         (event instanceof CardAction &&
//             event.data.actionName === CardActionOptions.DCW_GUESS &&
//             event.sender === game.player(other(self.side))) ||
//         (event instanceof CardAction &&
//             event.data.actionName === CardActionOptions.DCW_PICK &&
//             event.sender === game.player(self.side)) ||
//         (event instanceof C2SClarifyCardEvent &&
//             event.data.justification === ClarificationJustification.DCW &&
//             event.sender === game.player(self.side)) ||
//         (event instanceof CardAction &&
//             event.data.actionName === CardActionOptions.DCW_SCARE &&
//             event.sender === game.player(self.side)) ||
//         (event instanceof Abstract2SScareAction &&
//             event.isForced() && event.sender === undefined));
//
//
//     game.player(self.side)?.queueSend(multiClarifyFactory(
//         sideTernary(self.side, game.deckA, game.deckB),
//         ClarificationJustification.DCW));
// });
// wrap(cards["og-035"]!, CardTriggerType.SCARE_INTERRUPT_EFFECT_TYPE, (orig, {self, scared, scarer, stat, game, event})=>{
//     return ScareEffectOwner.SCARED_ONLY;
// });
// wrap(cards["og-035"]!, CardTriggerType.INTERRUPT_SCARE, (orig,
//                                                          {self, scared, scarer, stat, game, origEvent, next, result})=>{
//     if(orig) orig({self, scared, scarer, stat, game, origEvent,next, result});
//
//     if(sideTernary(self.side, game.fieldsA, game.fieldsB).find(card=>card?.id === self.id) === undefined)
//         return;
//
//     if(!(game.state instanceof TurnState && //is a turn
//         game.state.turn !== self.side && // is opponents turn
//         self.getMiscData(CardMiscDataStrings.ALREADY_ACTIONED) !== true &&//havent done this already
//         stat !== "card"//we can actually defend against this
//     ))
//         return;
//
//     self.setMiscData(CardMiscDataStrings.PAUSED_SCARE, [result, next]);
//     self.setMiscData(CardMiscDataStrings.COWGIRL_COYOTE_TARGET,
//         sideTernary(origEvent.data.scaredPos[1], game.fieldsA, game.fieldsB)[origEvent.data.scaredPos[0]-1]);
//     game.setMiscData(GameMiscDataStrings.NEXT_ACTION_SHOULD_BE[self.side], CardActionOptions.COWGIRL_COYOTE_INCREASE);
//     game.freeze(event=>
//         event instanceof CardAction &&
//         event.data.actionName === CardActionOptions.COWGIRL_COYOTE_INCREASE &&
//         event.sender === game.player(self.side));
//     game.player(self.side)?.queueSend(new CardAction({
//         actionName:CardActionOptions.COWGIRL_COYOTE_INCREASE,
//         cardData:{data:{
//             stat,
//             pos:origEvent.data.scaredPos,
//             otherPos:origEvent.data.scarerPos,
//         }}
//     }));
//
//     return true;
// });
// wrap(cards["og-035"]!, CardTriggerType.ON_RUNAWAY, (orig, {self, scarer, toRunaway, stat, game})=>{
//     if(orig) orig({self, toRunaway: toRunaway, scarer, stat, game});
//
//     const target = self.getMiscData(CardMiscDataStrings.COWGIRL_COYOTE_TARGET);
//     self.setMiscData(CardMiscDataStrings.COWGIRL_COYOTE_TARGET,undefined);
//     if(target !== undefined)
//         delete target.getMiscData(CardMiscDataStrings.TEMP_STAT_UPGRADES)![self.cardData.name+self.cardData.id];
// });
// wrap(cards["og-035"]!, CardTriggerType.TURN_START, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//     self.setMiscData(CardMiscDataStrings.ALREADY_ACTIONED, false);
// });
// customAllowWhen(cards["og-035"]!, CardActionOptions.COWGIRL_COYOTE_INCREASE, {
//     turnState:State.EITHER,
//     yourTurn:State.REQUIRED_INVALID,
//     drawnToStart:State.EITHER,
//     free:true,
// });
// customAllowWhen(cards["og-043"]!, CardActionOptions.CLOUD_CAT_PICK, {
//     turnState:State.EITHER,
//     yourTurn:State.EITHER,
//     drawnToStart:State.EITHER,
//     free:true,
// });
