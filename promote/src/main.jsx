import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  useParams,
  useLocation,
  Navigate,
  Link,
} from "react-router-dom";
import { Providers, Loading, ErrorState, useSession } from "./lib";
import {
  Platform,
  Profile,
  BookPage,
  EventPage,
  EventsPage,
  GuestPage,
  LoginPage,
  InvitePage,
  SetupPage,
  WorkspacePicker,
} from "./public";
import { ThemeProvider, SkipLink } from "./ui";
import "./app.css";
const Dashboard = lazy(() => import("./dashboard"));
const Admin = lazy(() => import("./admin"));
const Delivery = lazy(() =>
  import("./client-deliveries").then((module) => ({
    default: module.ClientDeliveryPage,
  })),
);
class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    return this.state.error ? (
      <div className="app-error">
        <ErrorState
          error="This page could not load. Your saved records are safe."
          retry={() => window.location.reload()}
        />
      </div>
    ) : (
      this.props.children
    );
  }
}
function RootPage() {
  const { bootstrap, error } = useSession();
  if (error)
    return <ErrorState error={error} retry={() => window.location.reload()} />;
  if (!bootstrap) return <Loading />;
  return bootstrap.tenant ? (
    <Profile slugOverride={bootstrap.tenant.slug} />
  ) : (
    <Platform />
  );
}
function ProtectedPage({ children, adminOnly = false }) {
  const { slug } = useParams(),
    location = useLocation(),
    session = useSession();
  if (session.loading) return <Loading />;
  if (session.error)
    return (
      <ErrorState
        error={session.error}
        retry={() => window.location.reload()}
      />
    );
  if (!session.user)
    return (
      <Navigate
        to={`/login?return=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  const allowed = adminOnly
    ? session.user.role === "admin"
    : session.user.role === "admin" ||
      session.memberships.some((membership) => membership.slug === slug);
  return allowed ? children : <Navigate to="/workspaces" replace />;
}
function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-paper px-5 text-center">
      <div className="max-w-md">
        <p className="font-display text-8xl leading-none font-[400] text-brand italic">404</p>
        <h1 className="mt-4 font-display text-4xl font-[460] tracking-[-0.03em] text-ink">This page isn’t here.</h1>
        <p className="mt-3 text-[15px] text-muted">
          The link may be old or mistyped. Check the address, or go back to somewhere familiar.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">Go to the home page</Link>
          <button type="button" className="btn btn-outline" onClick={() => window.history.back()}>
            Go back
          </button>
        </div>
      </div>
    </main>
  );
}
function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<RootPage />} />
        <Route path="/discover" element={<Platform discover />} />
        <Route path="/p/:slug" element={<Profile />} />
        <Route path="/p/:slug/book" element={<BookPage />} />
        <Route path="/p/:slug/events" element={<EventsPage />} />
        <Route path="/p/:slug/events/:eventId" element={<EventPage />} />
        <Route path="/book" element={<BookPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="/manage/:kind/:id" element={<GuestPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/join"
          element={
            <ProtectedPage adminOnly>
              <Navigate to="/admin/businesses?create=1" replace />
            </ProtectedPage>
          }
        />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route path="/delivery/:deliveryId" element={<Delivery />} />
        <Route path="/workspaces" element={<WorkspacePicker />} />
        <Route
          path="/dashboard/:slug/:tab?"
          element={
            <ProtectedPage>
              <Dashboard />
            </ProtectedPage>
          }
        />
        <Route
          path="/admin/:tab?"
          element={
            <ProtectedPage adminOnly>
              <Admin />
            </ProtectedPage>
          }
        />
        <Route
          path="*"
          element={<NotFound />}
        />
      </Routes>
    </Suspense>
  );
}
createRoot(document.getElementById("root")).render(
  <Boundary>
    <ThemeProvider>
      <BrowserRouter>
        <Providers>
          <SkipLink />
          <AppRoutes />
        </Providers>
      </BrowserRouter>
    </ThemeProvider>
  </Boundary>,
);
