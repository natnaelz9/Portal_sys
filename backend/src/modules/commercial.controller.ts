import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQuery, paginated, skipTake } from '../common/dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Access, Roles } from '../auth/roles';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CommercialController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('countries')
  @Roles(...Access.buyersView, ...Access.documentsView)
  countries() {
    return this.prisma.country.findMany({ orderBy: { name: 'asc' } });
  }

  @Post('countries')
  @Roles(...Access.buyersWrite)
  createCountry(@Body() body: Prisma.CountryCreateInput) {
    return this.prisma.country.create({ data: body });
  }

  @Get('buyers')
  @Roles(...Access.buyersView)
  async buyers(@Query() query: PaginationQuery) {
    const { skip, take, page, limit } = skipTake(query);
    const where: Prisma.BuyerWhereInput = query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { code: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.buyer.findMany({
        where,
        skip,
        take,
        include: { country: true, _count: { select: { contracts: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.buyer.count({ where }),
    ]);
    return paginated(items, total, page, limit);
  }

  @Get('buyers/:id')
  @Roles(...Access.buyersView)
  buyer(@Param('id') id: string) {
    return this.prisma.buyer.findUniqueOrThrow({
      where: { id },
      include: {
        country: true,
        contacts: true,
        agreements: true,
        communications: { orderBy: { createdAt: 'desc' } },
        contracts: { include: { orders: true } },
      },
    });
  }

  @Post('buyers')
  @Roles(...Access.buyersWrite)
  createBuyer(@Body() body: Prisma.BuyerUncheckedCreateInput) {
    return this.prisma.buyer.create({ data: body });
  }

  @Patch('buyers/:id')
  @Roles(...Access.buyersWrite)
  updateBuyer(@Param('id') id: string, @Body() body: Prisma.BuyerUncheckedUpdateInput) {
    return this.prisma.buyer.update({ where: { id }, data: body });
  }

  @Post('buyer-contacts')
  @Roles(...Access.buyersWrite)
  contact(@Body() body: Prisma.BuyerContactUncheckedCreateInput) {
    return this.prisma.buyerContact.create({ data: body });
  }

  @Post('price-agreements')
  @Roles(...Access.buyersWrite)
  agreement(@Body() body: Prisma.PriceAgreementUncheckedCreateInput) {
    return this.prisma.priceAgreement.create({
      data: { ...body, validFrom: new Date(body.validFrom), validTo: new Date(body.validTo) },
    });
  }

  @Post('buyer-notes')
  @Roles(...Access.buyersWrite)
  note(@Body() body: Prisma.BuyerNoteUncheckedCreateInput) {
    return this.prisma.buyerNote.create({ data: body });
  }

  @Get('export-contracts')
  @Roles(...Access.exportView)
  contracts() {
    return this.prisma.exportContract.findMany({
      include: { buyer: { include: { country: true } }, orders: true },
      orderBy: { signedAt: 'desc' },
    });
  }

  @Post('export-contracts')
  @Roles(...Access.exportWrite)
  createContract(@Body() body: Prisma.ExportContractUncheckedCreateInput) {
    return this.prisma.exportContract.create({
      data: { ...body, signedAt: new Date(body.signedAt) },
    });
  }

  @Get('sales-orders')
  @Roles(...Access.exportView)
  orders() {
    return this.prisma.salesOrder.findMany({
      include: { contract: { include: { buyer: true } }, shipments: true },
      orderBy: { orderDate: 'desc' },
    });
  }

  @Post('sales-orders')
  @Roles(...Access.exportWrite)
  createOrder(@Body() body: Prisma.SalesOrderUncheckedCreateInput) {
    return this.prisma.salesOrder.create({
      data: {
        ...body,
        orderDate: new Date(body.orderDate),
        deliveryDate: body.deliveryDate ? new Date(body.deliveryDate) : undefined,
      },
    });
  }

  @Patch('sales-orders/:id')
  @Roles(...Access.exportWrite)
  updateOrder(@Param('id') id: string, @Body() body: Prisma.SalesOrderUncheckedUpdateInput) {
    return this.prisma.salesOrder.update({ where: { id }, data: body });
  }

  @Get('shipments')
  @Roles(...Access.exportView)
  shipments() {
    return this.prisma.shipment.findMany({
      include: {
        salesOrder: { include: { contract: { include: { buyer: true } } } },
        lots: { include: { batch: true } },
        documents: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('shipments')
  @Roles(...Access.exportWrite)
  createShipment(@Body() body: Prisma.ShipmentUncheckedCreateInput) {
    return this.prisma.shipment.create({
      data: {
        ...body,
        etd: body.etd ? new Date(body.etd) : undefined,
        eta: body.eta ? new Date(body.eta) : undefined,
      },
    });
  }

  @Post('shipments/:id/lots')
  @Roles(...Access.exportWrite)
  async addLot(
    @Param('id') id: string,
    @Body() body: { batchId: string; quantityKg: number; bags: number },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const lot = await tx.shipmentLot.create({ data: { shipmentId: id, ...body } });
      await tx.stockBatch.update({
        where: { id: body.batchId },
        data: { quantityKg: { decrement: body.quantityKg }, bags: { decrement: body.bags }, status: 'RESERVED' },
      });
      return lot;
    });
  }

  @Get('documents')
  @Roles(...Access.documentsView)
  documents() {
    return this.prisma.exportDocument.findMany({
      include: { shipment: true, certificate: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('documents')
  @Roles(...Access.documentsWrite)
  createDocument(@Body() body: Prisma.ExportDocumentUncheckedCreateInput) {
    return this.prisma.exportDocument.create({ data: body });
  }

  @Post('documents/generate/:shipmentId')
  @Roles(...Access.documentsWrite)
  async generate(@Param('shipmentId') shipmentId: string) {
    const shipment = await this.prisma.shipment.findUniqueOrThrow({
      where: { id: shipmentId },
      include: {
        lots: { include: { batch: true } },
        salesOrder: { include: { contract: { include: { buyer: { include: { country: true } } } } } },
      },
    });
    const contract = shipment.salesOrder.contract;
    const invoiceNotes = [
      `Buyer: ${contract.buyer.name} (${contract.buyer.country.name})`,
      `Contract: ${contract.number}`,
      `Quantity: ${shipment.quantityKg} kg / ${shipment.bags} bags`,
      `Unit price: ${contract.unitPrice} ${contract.currency}`,
      `Amount: ${Number(contract.unitPrice) * Number(shipment.quantityKg)} ${contract.currency}`,
      `Incoterm: ${contract.incoterm}`,
      `Route: ${shipment.originPort} to ${shipment.destPort}`,
    ].join('\n');
    const packingNotes = shipment.lots.length
      ? shipment.lots
          .map((l) => `${l.batch.lotNumber}: ${l.quantityKg} kg, ${l.bags} bags, ${l.batch.grade} ${l.batch.process}`)
          .join('\n')
      : `${shipment.quantityKg} kg in ${shipment.bags} bags`;

    return this.prisma.$transaction([
      this.prisma.exportDocument.create({
        data: {
          shipmentId,
          type: 'COMMERCIAL_INVOICE',
          title: `Commercial Invoice ${shipment.number}`,
          status: 'SUBMITTED',
          notes: invoiceNotes,
        },
      }),
      this.prisma.exportDocument.create({
        data: {
          shipmentId,
          type: 'PACKING_LIST',
          title: `Packing List ${shipment.number}`,
          status: 'SUBMITTED',
          notes: packingNotes,
        },
      }),
    ]);
  }

  @Post('documents/:id/approve')
  @Roles(...Access.documentsApprove)
  approveDoc(@Param('id') id: string) {
    return this.prisma.exportDocument.update({
      where: { id },
      data: { status: 'APPROVED', approvedAt: new Date() },
    });
  }

  @Post('documents/:id/reject')
  @Roles(...Access.documentsApprove)
  rejectDoc(@Param('id') id: string) {
    return this.prisma.exportDocument.update({ where: { id }, data: { status: 'REJECTED' } });
  }
}
