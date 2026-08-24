import type {
  Branch,
  Catalog,
  Category,
  Customer,
  Order,
  OrderItem,
  Prisma,
  Product,
  User,
} from '@prisma/client';

/**
 * Prisma enumlari katta harfda ('NEW'), frontend esa kichik harfni kutadi
 * ('new') — shu yerda ikkalasi bir-biriga o'giriladi.
 */
export const toApiEnum = <T extends string>(value: T): Lowercase<T> =>
  value.toLowerCase() as Lowercase<T>;

export const toDbEnum = <T extends string>(value: string): T =>
  value.toUpperCase() as T;

// --- kategoriya --------------------------------------------------------

type CategoryWithParent = Category & { parent?: Category | null };

export function toCategory(row: CategoryWithParent) {
  return {
    id: row.id,
    nameUz: row.nameUz,
    nameRu: row.nameRu,
    parentId: row.parentId,
    parentName: row.parent ? row.parent.nameUz : null,
  };
}

// --- maxsulot -----------------------------------------------------------

type ProductWithCategory = Product & { category?: Category | null };

export function toProduct(row: ProductWithCategory) {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.categoryId ?? '',
    categoryName: row.category ? row.category.nameUz : '',
    price: row.price,
    description: row.description,
    image: row.image ?? undefined,
  };
}

// --- filial --------------------------------------------------------------

export function toBranch(row: Branch) {
  return {
    id: row.id,
    nameUz: row.nameUz,
    nameRu: row.nameRu,
    landmark: row.landmark,
    opensAt: row.opensAt,
    closesAt: row.closesAt,
    address: row.address,
  };
}

// --- katalog -------------------------------------------------------------

type CatalogWithRelations = Catalog & {
  branch?: Branch | null;
  products?: Product[];
};

export function toCatalog(row: CatalogWithRelations) {
  const products = row.products ?? [];
  return {
    id: row.id,
    nameUz: row.nameUz,
    nameRu: row.nameRu,
    branchId: row.branchId,
    branchName: row.branch ? row.branch.nameUz : '',
    status: toApiEnum(row.status),
    productIds: products.map((product) => product.id),
    productsCount: products.length,
  };
}

/** Kataloglar uchun standart include — serializer kutgan bog'lanishlar. */
export const catalogInclude = {
  branch: true,
  products: true,
} satisfies Prisma.CatalogInclude;

// --- mijoz ---------------------------------------------------------------

export function toCustomer(row: Customer) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    ordersCount: row.ordersCount,
    status: toApiEnum(row.status),
  };
}

// --- buyurtma ------------------------------------------------------------

type OrderWithRelations = Order & {
  branch?: Branch | null;
  courier?: User | null;
  items?: OrderItem[];
};

/** "Max Way Maksim Gorkiy" -> "MW Maksim Gorkiy" (detal panelidagi ko'rinish). */
function shortBranch(name: string): string {
  const words = name.split(' ').filter(Boolean);
  if (words.length < 3) return name;
  return `${words[0][0]}${words[1][0]} ${words.slice(2).join(' ')}`;
}

/** Buyurtma kartochkasidagi mm:ss sanoq. */
function elapsedOf(createdAt: Date): string {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - createdAt.getTime()) / 1000),
  );
  const minutes = Math.floor(seconds / 60) % 100;
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function toOrder(row: OrderWithRelations) {
  const branchName = row.branch ? row.branch.nameUz : '';
  return {
    id: row.id,
    number: row.number,
    elapsed: elapsedOf(row.createdAt),
    status: toApiEnum(row.status),
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    itemsTotal: row.itemsTotal,
    deliveryPrice: row.deliveryPrice,
    total: row.total,
    payment: toApiEnum(row.payment),
    operator: row.operator,
    courierName: row.courier ? row.courier.name : '',
    branchName,
    branchShort: shortBranch(branchName),
    address: row.address,
    foodRating: row.foodRating,
    serviceRating: row.serviceRating,
    items: (row.items ?? []).map((item) => ({
      productId: item.productId ?? '',
      name: item.name,
      qty: item.qty,
      price: item.price,
    })),
    createdAt: row.createdAt.toISOString(),
  };
}

/** Buyurtmalar uchun standart include — serializer kutgan bog'lanishlar. */
export const orderInclude = {
  branch: true,
  courier: true,
  items: true,
} satisfies Prisma.OrderInclude;

// --- foydalanuvchi --------------------------------------------------------

type UserWithBranch = User & { branch?: Branch | null };

export function toUser(row: UserWithBranch) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    role: toApiEnum(row.role),
    address: row.address ?? '',
    branchName: row.branch ? row.branch.nameUz : '',
  };
}
