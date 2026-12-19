import { DefaultSession } from "next-auth";

/**
 * Extiende las definiciones de tipos de NextAuth para incluir propiedades
 * personalizadas del usuario (id y role) en la sesión, el objeto User
 * y el token JWT, permitiendo acceder a ellas de forma tipada
 * en toda la aplicación.
 */

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: number;
    } & DefaultSession["user"];
  }

  interface User {
    role: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: number;
  }
}
