// apps/api/src/common/base.repository.ts
export interface BaseRepository<T, CreateInput> {
  findById(id: string): Promise<T | null>;
  create(data: CreateInput): Promise<T>;
}
