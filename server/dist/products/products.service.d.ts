import type { ProductFilters } from '../types';
export declare const PRODUCT_SELECT: {
    id: boolean;
    name: boolean;
    slug: boolean;
    description: boolean;
    price: boolean;
    salePrice: boolean;
    style: boolean;
    material: boolean;
    widthCm: boolean;
    depthCm: boolean;
    heightCm: boolean;
    model3dUrl: boolean;
    stock: boolean;
    status: boolean;
    ratingAvg: boolean;
    reviewCount: boolean;
    soldCount: boolean;
    createdAt: boolean;
    seller: {
        select: {
            id: boolean;
            shopName: boolean;
            slug: boolean;
        };
    };
    category: {
        select: {
            id: boolean;
            name: boolean;
            slug: boolean;
        };
    };
    images: {
        select: {
            id: boolean;
            url: boolean;
            isPrimary: boolean;
            sortOrder: boolean;
        };
        orderBy: {
            sortOrder: "asc";
        };
    };
    variants: {
        select: {
            id: boolean;
            colorName: boolean;
            colorHex: boolean;
            materialMapUrl: boolean;
            priceDelta: boolean;
            stock: boolean;
        };
    };
};
export declare function getProducts(filters: ProductFilters): Promise<{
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
}>;
export declare function getProductBySlug(slug: string): Promise<{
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
} | null>;
export declare function getRelatedProducts(productId: string, categoryId: string, limit?: number): Promise<{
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
}[]>;
export declare function getCategories(): Promise<{
    name: string;
    id: string;
    roomType: string;
    slug: string;
    parentId: string | null;
}[]>;
export declare function getCompleteLook(productId: string, style: string, categorySlug: string): Promise<{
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
}[]>;
export declare function getFrequentlyBoughtTogether(productId: string): Promise<{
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
}[]>;
export declare function seedInitialData(): Promise<void>;
export declare function formatProduct(p: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    price: unknown;
    salePrice: unknown | null;
    style: string | null;
    material: string | null;
    widthCm: number | null;
    depthCm: number | null;
    heightCm: number | null;
    model3dUrl: string | null;
    stock: number;
    status: string;
    ratingAvg: unknown;
    reviewCount: number;
    soldCount: number;
    createdAt: Date;
    seller: {
        id: string;
        shopName: string;
        slug: string;
    };
    category: {
        id: string;
        name: string;
        slug: string;
    };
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
        materialMapUrl: string | null;
        priceDelta: unknown;
        stock: number;
    }[];
}): {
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
};
//# sourceMappingURL=products.service.d.ts.map