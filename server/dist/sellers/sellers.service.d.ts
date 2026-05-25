export declare function getSellerBySlug(slug: string): Promise<{
    id: string;
    shopName: string;
    slug: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    description: string | null;
    status: import(".prisma/client").$Enums.SellerStatus;
    rating: number;
    productCount: number;
    createdAt: string;
} | null>;
export declare function getSellerProducts(slug: string, page?: number, limit?: number): Promise<{
    products: {
        id: string;
        sellerId: string;
        sellerName: string;
        sellerSlug: string;
        categoryId: string;
        categoryName: string;
        categorySlug: string;
        name: string;
        slug: string;
        description: string;
        price: number;
        salePrice: number | undefined;
        style: string;
        material: string;
        widthCm: number;
        depthCm: number;
        heightCm: number;
        model3dUrl: string | undefined;
        stock: number;
        status: "draft" | "active" | "inactive";
        ratingAvg: number;
        reviewCount: number;
        soldCount: number;
        createdAt: string;
        images: {
            id: string;
            url: string;
            isPrimary: boolean;
            sortOrder: number;
        }[];
        variants: {
            id: string;
            colorName: string;
            colorHex: string;
            materialMapUrl: string | undefined;
            priceDelta: number;
            stock: number;
        }[];
    }[];
    total: number;
    page: number;
    limit: number;
} | null>;
export declare function getMySeller(userId: string): Promise<{
    id: string;
    createdAt: Date;
    userId: string;
    status: import(".prisma/client").$Enums.SellerStatus;
    rating: import("@prisma/client/runtime/library").Decimal;
    description: string | null;
    slug: string;
    shopName: string;
    logoUrl: string | null;
    bannerUrl: string | null;
} | null>;
export declare function registerSeller(userId: string, data: {
    shopName: string;
    description?: string;
}): Promise<{
    id: string;
    createdAt: Date;
    userId: string;
    status: import(".prisma/client").$Enums.SellerStatus;
    rating: import("@prisma/client/runtime/library").Decimal;
    description: string | null;
    slug: string;
    shopName: string;
    logoUrl: string | null;
    bannerUrl: string | null;
}>;
export declare function updateSeller(userId: string, data: {
    shopName?: string;
    description?: string;
    logoUrl?: string;
    bannerUrl?: string;
}): Promise<{
    id: string;
    createdAt: Date;
    userId: string;
    status: import(".prisma/client").$Enums.SellerStatus;
    rating: import("@prisma/client/runtime/library").Decimal;
    description: string | null;
    slug: string;
    shopName: string;
    logoUrl: string | null;
    bannerUrl: string | null;
}>;
export declare function getMyProducts(userId: string, page?: number, limit?: number): Promise<{
    products: {
        id: string;
        name: string;
        slug: string;
        price: number;
        salePrice: number | undefined;
        status: import(".prisma/client").$Enums.ProductStatus;
        stock: number;
        categoryName: string;
        categorySlug: string;
        primaryImage: string;
        ratingAvg: number;
        reviewCount: number;
        soldCount: number;
        createdAt: string;
    }[];
    total: number;
    page: number;
    limit: number;
    sellerId: string;
}>;
interface ProductInput {
    name: string;
    categoryId: string;
    price: number;
    salePrice?: number | null;
    description?: string;
    style?: string;
    material?: string;
    widthCm?: number;
    depthCm?: number;
    heightCm?: number;
    model3dUrl?: string;
    stock: number;
    images: {
        url: string;
        isPrimary?: boolean;
    }[];
    variants?: {
        colorName: string;
        colorHex: string;
        priceDelta?: number;
        stock?: number;
    }[];
}
export declare function addProduct(userId: string, data: ProductInput): Promise<{
    images: {
        id: string;
        productId: string;
        url: string;
        isPrimary: boolean;
        sortOrder: number;
    }[];
    variants: {
        id: string;
        productId: string;
        stock: number;
        colorName: string;
        colorHex: string;
        materialMapUrl: string | null;
        priceDelta: import("@prisma/client/runtime/library").Decimal;
    }[];
} & {
    name: string;
    id: string;
    createdAt: Date;
    status: import(".prisma/client").$Enums.ProductStatus;
    description: string | null;
    style: string | null;
    sellerId: string;
    categoryId: string;
    slug: string;
    price: import("@prisma/client/runtime/library").Decimal;
    salePrice: import("@prisma/client/runtime/library").Decimal | null;
    material: string | null;
    widthCm: number | null;
    depthCm: number | null;
    heightCm: number | null;
    model3dUrl: string | null;
    stock: number;
    ratingAvg: import("@prisma/client/runtime/library").Decimal;
    reviewCount: number;
    soldCount: number;
}>;
export declare function updateProduct(userId: string, productId: string, data: Partial<Omit<ProductInput, 'images' | 'variants'>>): Promise<{
    name: string;
    id: string;
    createdAt: Date;
    status: import(".prisma/client").$Enums.ProductStatus;
    description: string | null;
    style: string | null;
    sellerId: string;
    categoryId: string;
    slug: string;
    price: import("@prisma/client/runtime/library").Decimal;
    salePrice: import("@prisma/client/runtime/library").Decimal | null;
    material: string | null;
    widthCm: number | null;
    depthCm: number | null;
    heightCm: number | null;
    model3dUrl: string | null;
    stock: number;
    ratingAvg: import("@prisma/client/runtime/library").Decimal;
    reviewCount: number;
    soldCount: number;
}>;
export declare function deleteProduct(userId: string, productId: string): Promise<void>;
export declare function getSellerStats(userId: string): Promise<{
    shopName: string;
    slug: string;
    status: import(".prisma/client").$Enums.SellerStatus;
    totalProducts: number;
    activeProducts: number;
    orderCount: number;
    revenue: number;
}>;
export {};
//# sourceMappingURL=sellers.service.d.ts.map