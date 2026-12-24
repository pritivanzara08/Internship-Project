import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getSecret } from "@/lib/session";
import jwt from "jsonwebtoken";
import type { GetServerSideProps } from "next";

export const adminOnly: GetServerSideProps = async ({ req }) => {
    const toLogin = { redirect: { destination: "/login", permanent: false } };

    let userId: string;
    try {
        userId = (jwt.verify(req.cookies[COOKIE_NAME] ?? "", getSecret()) as { userId: string }).userId;
    } catch {
        return toLogin;
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    return user?.role === "admin" ? { props: {} } : toLogin;
};