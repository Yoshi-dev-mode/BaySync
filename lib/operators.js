export const operators = {
  alps: { name: 'ALPS The Bus', aliases: 'alps the bus inc' },
  bsc: { name: 'Batman Star Express', aliases: 'bsc nasugbu batman starexpress' },
  ceres: { name: 'Ceres Transport', aliases: 'ceres transport inc' },
  dltb: { name: 'DLTB Co.', aliases: 'dltbco del monte land transport bus company' },
  goldstar: { name: 'Gold Star Bus Transit', aliases: 'goldstar transit corp' },
  jam: { name: 'JAM Liner', aliases: 'jam bus liner jam lines inc jam transit' },
  japs: { name: 'JAPS Transport', aliases: 'japs transport inc' },
  delarosa: { name: 'N. Dela Rosa Liner', aliases: 'delarosa liner' },
  primier: { name: 'Primier Class 3 Transport', aliases: 'premier class 3 transport corp' },
  rrcg: { name: 'RRCG Transport', aliases: 'rrcg transport system inc' },
  supreme: { name: 'Supreme Transliner', aliases: 'supreme trans liner inc' },
};

export function operatorTerms(operator) {
  return `${operator.name} ${operator.aliases}`.toLowerCase();
}

export function findOperators(query) {
  const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return Object.entries(operators).filter(([, operator]) => words.every(word => operatorTerms(operator).includes(word)));
}
