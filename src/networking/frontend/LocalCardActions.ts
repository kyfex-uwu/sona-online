import VisualCard from "../../client/VisualCard.js";
import {Side, sideTernary, wrap} from "../../consts.js";
import cards from "../../Cards.js";
import {CardTriggerType} from "../../CardData.js";
import {getLocalGame} from "./LocalGameServer.js";

// wrap(cards["og-025"]!, CardTriggerType.PLACED, (orig, {self, game})=>{
//     if(orig) orig({self, game});
//     console.log("ae")
//     sideTernary(self.side, getLocalGame().deckA, getLocalGame().deckB).drawCard(true);
// })

export function brownieDraw(id:number){
    const card = getLocalGame().elements.find(element => VisualCard.getExactVisualCard(element) &&
        (element as VisualCard).logicalCard.id === id) as VisualCard;
    if (card) {
        sideTernary(card.logicalCard.side, getLocalGame().deckA, getLocalGame().deckB).removeCard(card);
        sideTernary(card.logicalCard.side, getLocalGame().handA, getLocalGame().handB).addCard(card);
        card.flipFaceup();
        sideTernary(card.logicalCard.side, getLocalGame().deckA, getLocalGame().deckB).shuffle();
    }
}

export function worickRescue(id:number, side:Side){
    const removeFrom = sideTernary(side, getLocalGame().runawayA, getLocalGame().runawayB);
    const cardToRemove = getLocalGame().elements.find(element =>
        VisualCard.getExactVisualCard(element) !== undefined &&
        element instanceof VisualCard && element.logicalCard.id === id) as VisualCard;
    removeFrom.removeCard(cardToRemove);
    sideTernary(side, getLocalGame().handA, getLocalGame().handB).addCard(cardToRemove);
}

export function amberPick(which:"keep_1"|"keep_2", side:Side){
    const toReorder = sideTernary(side, getLocalGame().deckA, getLocalGame().deckB).getCards();
    let [card1, card2] = [toReorder.at(-1), toReorder.at(-2)];
    card1?.flipFaceup();
    card2?.flipFaceup();
    if(which === "keep_2") [card1, card2] = [card2, card1];
    if(card1 !== undefined) sideTernary(side, getLocalGame().handA, getLocalGame().handB).addCard(card1);
    if(card2 !== undefined) sideTernary(side, getLocalGame().runawayA, getLocalGame().runawayB).addCard(card2);
    getLocalGame().state.decrementTurn();
}

export function furmakerPick(id:number, side:Side){
    const removeFrom = sideTernary(side, getLocalGame().deckA, getLocalGame().deckB);
    const cardToRemove = getLocalGame().elements.find(element =>
        VisualCard.getExactVisualCard(element) !== undefined &&
        element instanceof VisualCard && element.logicalCard.id === id) as VisualCard;
    removeFrom.removeCard(cardToRemove);
    cardToRemove.flipFaceup();
    sideTernary(side, getLocalGame().handA, getLocalGame().handB).addCard(cardToRemove);
    sideTernary(side, getLocalGame().deckA, getLocalGame().deckB).shuffle();
}

export function yashiReorder(reorder:[number?,number?,number?], side:Side){
    const deckDrawFrom = sideTernary(side, getLocalGame().deckA, getLocalGame().deckB);
    const cards = deckDrawFrom.getCards();
    for(const card of reorder.map(id=>cards.find(card=>card.logicalCard.id === id))
        .reverse()){
        if(card === undefined) continue;

        deckDrawFrom.removeCard(card);
        deckDrawFrom.addCard(card);
    }
}