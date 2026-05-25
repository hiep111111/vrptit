export declare function buildVNPayUrl(orderId: string, amount: number, ipAddr: string, orderInfo: string): string;
export declare function verifyVNPayReturn(query: Record<string, string>): boolean;
export interface CreateOrderInput {
    addressId?: string;
    shippingAddress: {
        fullName: string;
        phone: string;
        addressLine: string;
        ward?: string;
        district: string;
        city: string;
    };
    paymentMethod: 'vnpay' | 'momo' | 'cod' | 'bank_transfer';
    couponCode?: string;
    note?: string;
    items: Array<{
        productId: string;
        variantId?: string;
        quantity: number;
    }>;
}
export declare function createOrder(userId: string, input: CreateOrderInput): Promise<{
    items: ({
        product: {
            name: string;
            slug: string;
            images: {
                id: string;
                productId: string;
                url: string;
                isPrimary: boolean;
                sortOrder: number;
            }[];
        };
        variant: {
            colorName: string;
            colorHex: string;
        } | null;
    } & {
        id: string;
        productId: string;
        orderId: string;
        sellerId: string;
        variantId: string | null;
        quantity: number;
        unitPrice: import("@prisma/client/runtime/library").Decimal;
        subtotal: import("@prisma/client/runtime/library").Decimal;
    })[];
} & {
    id: string;
    createdAt: Date;
    userId: string;
    addressId: string | null;
    totalAmount: import("@prisma/client/runtime/library").Decimal;
    shippingAmount: import("@prisma/client/runtime/library").Decimal | null;
    discountAmount: import("@prisma/client/runtime/library").Decimal;
    couponCode: string | null;
    status: import(".prisma/client").$Enums.OrderStatus;
    paymentMethod: string | null;
    paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    shippingAddress: import("@prisma/client/runtime/library").JsonValue;
    trackingCode: string | null;
    note: string | null;
}>;
export declare function getMyOrders(userId: string): Promise<({
    items: ({
        product: {
            name: string;
            images: {
                id: string;
                productId: string;
                url: string;
                isPrimary: boolean;
                sortOrder: number;
            }[];
        };
    } & {
        id: string;
        productId: string;
        orderId: string;
        sellerId: string;
        variantId: string | null;
        quantity: number;
        unitPrice: import("@prisma/client/runtime/library").Decimal;
        subtotal: import("@prisma/client/runtime/library").Decimal;
    })[];
} & {
    id: string;
    createdAt: Date;
    userId: string;
    addressId: string | null;
    totalAmount: import("@prisma/client/runtime/library").Decimal;
    shippingAmount: import("@prisma/client/runtime/library").Decimal | null;
    discountAmount: import("@prisma/client/runtime/library").Decimal;
    couponCode: string | null;
    status: import(".prisma/client").$Enums.OrderStatus;
    paymentMethod: string | null;
    paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    shippingAddress: import("@prisma/client/runtime/library").JsonValue;
    trackingCode: string | null;
    note: string | null;
})[]>;
export declare function getOrderById(id: string, userId: string): Promise<{
    address: {
        id: string;
        fullName: string;
        phone: string;
        createdAt: Date;
        userId: string;
        addressLine: string;
        ward: string | null;
        district: string;
        city: string;
        isDefault: boolean;
    } | null;
    items: ({
        product: {
            name: string;
            slug: string;
            images: {
                id: string;
                productId: string;
                url: string;
                isPrimary: boolean;
                sortOrder: number;
            }[];
        };
        variant: {
            colorName: string;
            colorHex: string;
        } | null;
    } & {
        id: string;
        productId: string;
        orderId: string;
        sellerId: string;
        variantId: string | null;
        quantity: number;
        unitPrice: import("@prisma/client/runtime/library").Decimal;
        subtotal: import("@prisma/client/runtime/library").Decimal;
    })[];
} & {
    id: string;
    createdAt: Date;
    userId: string;
    addressId: string | null;
    totalAmount: import("@prisma/client/runtime/library").Decimal;
    shippingAmount: import("@prisma/client/runtime/library").Decimal | null;
    discountAmount: import("@prisma/client/runtime/library").Decimal;
    couponCode: string | null;
    status: import(".prisma/client").$Enums.OrderStatus;
    paymentMethod: string | null;
    paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    shippingAddress: import("@prisma/client/runtime/library").JsonValue;
    trackingCode: string | null;
    note: string | null;
}>;
export declare function cancelOrder(id: string, userId: string): Promise<{
    id: string;
    createdAt: Date;
    userId: string;
    addressId: string | null;
    totalAmount: import("@prisma/client/runtime/library").Decimal;
    shippingAmount: import("@prisma/client/runtime/library").Decimal | null;
    discountAmount: import("@prisma/client/runtime/library").Decimal;
    couponCode: string | null;
    status: import(".prisma/client").$Enums.OrderStatus;
    paymentMethod: string | null;
    paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    shippingAddress: import("@prisma/client/runtime/library").JsonValue;
    trackingCode: string | null;
    note: string | null;
}>;
export declare function confirmVNPayPayment(orderId: string): Promise<{
    id: string;
    createdAt: Date;
    userId: string;
    addressId: string | null;
    totalAmount: import("@prisma/client/runtime/library").Decimal;
    shippingAmount: import("@prisma/client/runtime/library").Decimal | null;
    discountAmount: import("@prisma/client/runtime/library").Decimal;
    couponCode: string | null;
    status: import(".prisma/client").$Enums.OrderStatus;
    paymentMethod: string | null;
    paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    shippingAddress: import("@prisma/client/runtime/library").JsonValue;
    trackingCode: string | null;
    note: string | null;
}>;
//# sourceMappingURL=orders.service.d.ts.map