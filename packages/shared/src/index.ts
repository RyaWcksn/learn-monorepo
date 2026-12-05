export type Item = {
  id: number;
  name: string;
  createdAt: string;
};

export type CreateItemInput = {
  name: string;
};

export type HealthResponse = {
  status: "ok";
};
