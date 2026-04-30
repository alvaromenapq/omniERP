import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { GetCatalogUseCase } from '../../application/use-cases/get-catalog.use-case';

@Controller('catalogs')
export class CatalogsController {
  constructor(private readonly getCatalogUseCase: GetCatalogUseCase) {}

  @Get(':type')
  async findByType(@Param('type') catalogType: string) {
    const catalog = await this.getCatalogUseCase.execute(catalogType);

    if (!catalog) {
      throw new NotFoundException(this.buildErrorMessage(catalogType));
    }

    return catalog;
  }

  private buildErrorMessage(catalogType: string): string {
    return `El catálogo '${catalogType}' no existe`;
  }
}
