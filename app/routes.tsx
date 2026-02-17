import type { RouteObject } from "react-router";
import { lazy } from "react";
import Root from "~/root";

const Login = lazy(() => import("~/routes/login"));
const ProtectedLayout = lazy(() => import("~/routes/protected-layout"));
const ListaExamenes = lazy(() => import("~/routes/mis-examenes/lista"));
const DetalleOrden = lazy(() => import("~/routes/mis-examenes/detalle"));
const HomeRedirect = lazy(() => import("~/routes/home"));

const routes: RouteObject[] = [
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: HomeRedirect },
      { path: "login", Component: Login },
      {
        path: "mis-examenes",
        Component: ProtectedLayout,
        children: [
          { index: true, Component: ListaExamenes },
          { path: ":id", Component: DetalleOrden },
        ],
      },
    ],
  },
];

export default routes;
