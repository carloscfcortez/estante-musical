"use client";
// Lembra (só nesta aba, em memória) que a partitura foi aberta a partir da lista,
// para o "Voltar" usar o histórico do navegador e manter a rolagem.
let openedFromList = false;
export const markOpenedFromList = () => { openedFromList = true; };
export const consumeOpenedFromList = () => { const v = openedFromList; openedFromList = false; return v; };
