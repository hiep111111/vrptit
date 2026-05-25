export declare function register(fullName: string, email: string, password: string): Promise<{
    user: {
        id: string;
        email: string;
        fullName: string;
        avatarUrl: string | null;
        role: import(".prisma/client").$Enums.UserRole;
    };
    accessToken: string;
    refreshToken: string;
}>;
export declare function login(email: string, password: string): Promise<{
    user: {
        id: string;
        email: string;
        googleId: string | null;
        fullName: string;
        avatarUrl: string | null;
        phone: string | null;
        role: import(".prisma/client").$Enums.UserRole;
        createdAt: Date;
    };
    accessToken: string;
    refreshToken: string;
}>;
export declare function refreshTokens(rawToken: string): Promise<{
    user: {
        id: string;
        email: string;
        fullName: string;
        avatarUrl: string | null;
        role: import(".prisma/client").$Enums.UserRole;
    };
    accessToken: string;
    refreshToken: string;
}>;
export declare function logout(rawToken: string): Promise<void>;
export declare function googleAuth(idToken: string): Promise<{
    user: {
        id: string;
        email: string;
        googleId: string | null;
        fullName: string;
        avatarUrl: string | null;
        phone: string | null;
        role: import(".prisma/client").$Enums.UserRole;
        createdAt: Date;
    };
    accessToken: string;
    refreshToken: string;
}>;
//# sourceMappingURL=auth.service.d.ts.map