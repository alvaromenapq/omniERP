import { Module } from '@nestjs/common';
import { OrdersModule } from './orders/orders.module';
import { CatalogsModule } from './catalogs/catalogs.module';

@Module({
  imports: [OrdersModule, CatalogsModule],
})
export class AppModule {}
