export interface CatalogItem {
  id: string;
  label: string;
}

export class Catalog {
  constructor(
    public readonly type: string,
    public readonly items: CatalogItem[],
  ) {}
}
