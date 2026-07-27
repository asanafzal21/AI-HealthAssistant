import { createRouter, createRoute, createRootRoute, redirect } from "@tanstack/react-router";
import { auth } from "@/lib/localdb";
import { AuthLayout } from "@/components/AuthLayout";
import { Landing } from "@/pages/Landing";
import { Auth } from "@/pages/Auth";
import { Dashboard } from "@/pages/Dashboard";
import { Assessment } from "@/pages/Assessment";
import { AssessmentResult } from "@/pages/AssessmentResult";
import { History } from "@/pages/History";
import { Chat } from "@/pages/Chat";
import { Profile } from "@/pages/Profile";
import { DiseaseMap } from "@/pages/DiseaseMap";

const rootRoute = createRootRoute();

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: Landing });

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth",
  component: Auth,
  validateSearch: (s) => ({ mode: s.mode === "signup" ? "signup" : "signin" }),
});

const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_authenticated",
  component: AuthLayout,
  beforeLoad: () => {
    const { data } = auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
});

const dashboardRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/dashboard", component: Dashboard });
const assessmentRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/assessment", component: Assessment });
const assessmentResultRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/assessment/$id", component: AssessmentResult });
const historyRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/history", component: History });
const chatRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/chat", component: Chat });
const chatThreadRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/chat/$threadId", component: Chat });
const profileRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/profile", component: Profile });
const diseaseMapRoute = createRoute({ getParentRoute: () => authenticatedRoute, path: "/disease-map", component: DiseaseMap });

const routeTree = rootRoute.addChildren([
  indexRoute,
  authRoute,
  authenticatedRoute.addChildren([
    dashboardRoute,
    assessmentRoute,
    assessmentResultRoute,
    historyRoute,
    chatRoute,
    chatThreadRoute,
    profileRoute,
    diseaseMapRoute,
  ]),
]);

export const router = createRouter({ routeTree });
