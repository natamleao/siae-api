import prisma from "../config/database";
import { Auth } from "@prisma/client";
import { Permissao } from "../enums/permissions";
import { RegisterAlunoData } from "../models/alunoModel";
import { RegisterFuncionarioData } from "../models/FuncionarioModel";

export class AuthRepository {
    public static async createAuth(data: { email: string; senha: string; permissao: Permissao }): Promise<Auth> {
        return prisma.auth.create({
            data: {
                email: data.email,
                senha: data.senha,
                permissao: data.permissao,
            }
        });
    }

    public static async findAuthByEmail(
        email: string,
    ): Promise<Auth | null> {
        return prisma.auth.findUnique({ where: { email } });
    }

    public static async findAuthByIdentifier(
        identifier: string,
    ): Promise<Auth | null> {
        const matricula = /^\d{6}$/.test(identifier) ? identifier : null;
        const siape = /^\d{7}$/.test(identifier) ? Number(identifier) : null;

        return prisma.auth.findFirst({
            where: {
                OR: [
                    { email: identifier },
                    ...(matricula !== null
                        ? [{ aluno: { is: { matricula } } }]
                        : []),
                    ...(siape !== null
                        ? [{ funcionario: { is: { siape } } }]
                        : []),
                ],
            },
        });
    }

    public static async findAuthById(id: number): Promise<Auth | null> {
        return prisma.auth.findUnique({ where: { id } });
    }

    public static async updatePassword(
        id: number,
        newPassword: string,
    ): Promise<Auth> {
        return prisma.auth.update({
            where: { id },
            data: { senha: newPassword },
        });
    }

    public static async updateResetToken(
        id: number,
        resetToken: string | null,
        resetTokenExpiry: Date | null,
    ): Promise<Auth> {
        return prisma.auth.update({
            where: { id },
            data: { resetToken, resetTokenExpiry },
        });
    }

    public static async clearResetToken(
        id: number,
        tokenHash: string,
    ): Promise<boolean> {
        const result = await prisma.auth.updateMany({
            where: {
                id,
                resetToken: tokenHash,
            },
            data: {
                resetToken: null,
                resetTokenExpiry: null,
            },
        });

        return result.count === 1;
    }

    public static async findAuthByResetToken(
        token: string,
    ): Promise<Auth | null> {
        return prisma.auth.findFirst({
            where: {
                resetToken: token,
                resetTokenExpiry: { gt: new Date() },
            },
        });
    }

    public static async consumeResetToken(
        userId: number,
        tokenHash: string,
        newHash: string,
    ): Promise<boolean> {
        const result = await prisma.auth.updateMany({
            where: {
                id: userId,
                resetToken: tokenHash,
                resetTokenExpiry: { gt: new Date() },
            },
            data: {
                senha: newHash,
                resetToken: null,
                resetTokenExpiry: null,
            },
        });

        return result.count === 1;
    }

    public static async createFuncionarioWithAuth(data: RegisterFuncionarioData) {
        return await prisma.$transaction(async (tx: any) => {
            const auth = await tx.auth.create({
                data: {
                    email: data.email,
                    senha: data.senha,
                    permissao: data.permissao,
                }
            });
            const funcionario = await tx.funcionario.create({
                data: {
                    nome: data.nome,
                    siape: data.siape,
                    authId: auth.id
                }
            });
            return { auth, funcionario };
        });
    }

    public static async createAuthWithAluno(data: RegisterAlunoData) {
        return await prisma.$transaction(async (tx: any) => {
            const auth = await tx.auth.create({
                data: {
                    email: data.email,
                    senha: data.senha,
                    permissao: Permissao.ALUNO
                }
            })

            const aluno = await tx.aluno.create({
                data: {
                    authId: auth.id,
                    nome: data.nome,
                    matricula: data.matricula
                }
            })
            return { auth, aluno };
        })
    }
}
