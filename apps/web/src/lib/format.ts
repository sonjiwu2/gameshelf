export function gameCount(count: number) {
  const last = count % 10;
  const lastTwo = count % 100;
  const word = lastTwo >= 11 && lastTwo <= 14 ? "игр" : last === 1 ? "игра" : last >= 2 && last <= 4 ? "игры" : "игр";
  return `${count} ${word}`;
}

export function collectionCount(count: number) {
  const last = count % 10;
  const lastTwo = count % 100;
  const word = lastTwo >= 11 && lastTwo <= 14 ? "подборок" : last === 1 ? "подборка" : last >= 2 && last <= 4 ? "подборки" : "подборок";
  return `${count} ${word}`;
}
