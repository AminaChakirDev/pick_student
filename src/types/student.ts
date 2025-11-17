export type RawStudent = {
  id: number;
  name: string;
};

export type Student = {
  id: number;
  name: string;
  participationCount: number;
  refusedCount: number;
};