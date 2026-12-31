export type Usage = {
  used: number;
  running: number;
  resetAt: number | null;
};

export type Quota = { ip: Usage; site: Usage };
