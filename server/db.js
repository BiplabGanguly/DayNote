import {PrismaClient} from '@prisma/client';
export const prisma=globalThis.__daynotePrisma??new PrismaClient();
if(process.env.NODE_ENV!=='production')globalThis.__daynotePrisma=prisma;
