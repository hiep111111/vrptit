export declare function getSellers(status?: string): Promise<{
    id: string;
    shopName: string;
    slug: string;
    status: import(".prisma/client").$Enums.SellerStatus;
    rating: number;
    productCount: number;
    ownerEmail: string;
    ownerName: string;
    createdAt: string;
}[]>;
export declare function updateSellerStatus(id: string, status: 'active' | 'suspended' | 'pending'): Promise<{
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
export declare function getAdminProducts(page?: number, limit?: number, status?: string): Promise<{
    products: {
        id: string;
        name: string;
        slug: string;
        price: number;
        status: import(".prisma/client").$Enums.ProductStatus;
        stock: number;
        sellerName: string;
        sellerSlug: string;
        categoryName: string;
        primaryImage: string;
        soldCount: number;
        createdAt: string;
    }[];
    total: number;
    page: number;
    limit: number;
}>;
export declare function updateProductStatus(id: string, status: 'active' | 'inactive' | 'draft'): Promise<{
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
export declare function getStats(): Promise<{
    totalUsers: number;
    totalSellers: number;
    pendingSellers: number;
    activeSellers: number;
    totalProducts: number;
    activeProducts: number;
    totalOrders: number;
    totalRevenue: number;
}>;
interface CouponInput {
    code: string;
    type: 'percentage' | 'fixed';
    value: number;
    minOrderAmount?: number;
    maxUses?: number;
    expiresAt?: string;
}
export declare function createCoupon(data: CouponInput): Promise<{
    id: string;
    expiresAt: Date | null;
    code: string;
    type: import(".prisma/client").$Enums.CouponType;
    value: import("@prisma/client/runtime/library").Decimal;
    minOrderAmount: import("@prisma/client/runtime/library").Decimal | null;
    maxUses: number | null;
    usedCount: number;
    isActive: boolean;
}>;
export declare function getCoupons(): Promise<{
    id: string;
    code: string;
    type: import(".prisma/client").$Enums.CouponType;
    value: number;
    minOrderAmount: number | undefined;
    maxUses: number | null;
    usedCount: number;
    expiresAt: string | undefined;
    isActive: boolean;
}[]>;
export declare function toggleCoupon(id: string, isActive: boolean): Promise<{
    id: string;
    expiresAt: Date | null;
    code: string;
    type: import(".prisma/client").$Enums.CouponType;
    value: import("@prisma/client/runtime/library").Decimal;
    minOrderAmount: import("@prisma/client/runtime/library").Decimal | null;
    maxUses: number | null;
    usedCount: number;
    isActive: boolean;
}>;
export {};
//# sourceMappingURL=admin.service.d.ts.map