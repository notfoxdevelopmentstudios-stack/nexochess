export type StockfishMessageHandler = (line: string) => void;

export type StockfishOptions = {
  elo?: number;
  limitStrength?: boolean;
};

