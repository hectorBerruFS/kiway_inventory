import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Habilita logs detallados de autenticación y eventos en consola (Cloud compute - Edge Functions en Netlify)cuando `AUTH_DEBUG="true"`.
 */
const AUTH_DEBUG = process.env.AUTH_DEBUG === "true";

/**
 * Instancia principal y utilidades de autenticación configuradas con Auth.js (NextAuth).
 *
 * @remarks
 * - **Estrategia:** JWT (`strategy: "jwt"`).
 * - **Proveedor:** Credenciales locales (`email` + `password`) validadas contra PostgreSQL con Drizzle ORM y `bcryptjs`.
 * - **Seguridad:** Revalida en cada ciclo JWT si el usuario sigue activo (`isActive`) y actualiza su `role` en tiempo real, invalidando la sesión si fue deshabilitado.
 *
 * @property handlers - Manejadores HTTP (`GET`, `POST`) para la ruta `/api/auth/[...nextauth]`.
 * @property auth - Función para obtener la sesión actual en Server Components, Middleware y Route Handlers.
 * @property signIn - Función para iniciar sesión desde Server Actions o componentes.
 * @property signOut - Función para cerrar la sesión activa.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      /**
       * Valida las credenciales ingresadas por el usuario contra la base de datos.
       *
       * @param credentials - Objeto con `email` y `password` enviados desde el formulario de login.
       * @returns Objeto de usuario autenticado (`id`, `name`, `email`, `role`) si es válido y está activo, o `null` si falla.
       */
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await db
          .select()
          .from(users)
          .where(eq(users.email, String(credentials.email).trim().toLowerCase()))
          .limit(1);

        if (user.length === 0 || !user[0].isActive) return null;

        const isValid = await compare(
          credentials.password as string,
          user[0].password
        );

        if (!isValid) return null;

        return {
          id: user[0].id,
          name: user[0].name,
          email: user[0].email,
          role: user[0].role,
        };
      },
    }),
  ],
  callbacks: {
       /**
     * Construye y refresca el JSON Web Token (JWT) en cada solicitud autenticada.
     *
     * @remarks
     * Persiste `id` y `role` al iniciar sesión y consulta la base de datos en cada validación
     * para sincronizar cambios de rol o revocar el acceso si `isActive` pasa a `false`.
     */
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: number }).role;
      }

      if (token.id) {
        const [currentUser] = await db
          .select({ role: users.role, isActive: users.isActive })
          .from(users)
          .where(eq(users.id, token.id))
          .limit(1);

        if (!currentUser?.isActive) return null;
        token.role = currentUser.role;
      }

      return token;
    },

     /**
     * Expone los campos personalizados del token (`id` y `role`) dentro del objeto `session.user`
     * accesible desde el cliente y el servidor.
     */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { role: number }).role = token.role as number;
      }
      return session;
    },
  },
  events: {
       /** Registra en consola el inicio y cierrede sesión exitoso cuando `AUTH_DEBUG` está activo. */
    async signIn({ user }) {
      if (AUTH_DEBUG) {
        console.log("[auth][event] sign_in", { userId: user.id, email: user.email });
      }
    },
    async signOut({ token, session }) {
      if (AUTH_DEBUG) {
        console.log("[auth][event] sign_out", {
          tokenId: token?.id,
          sessionUserId: session?.user?.id,
        });
      }
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  trustHost: true,
  debug: AUTH_DEBUG,
});
