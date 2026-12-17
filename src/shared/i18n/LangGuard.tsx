import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import NotFoundPage from "../../pages/NotFoundPage.tsx";

const SUPPORTED = new Set(["ru", "ro", "en"]);

/**
 * Routes like "/service/:lang" must only match real languages.
 * Anything else ("/nope-404", "/service/foo") is a 404, not a duplicate of the page.
 */
export default function LangGuard({ children }: { children: ReactNode }) {
  const { lang } = useParams();
  if (!lang || !SUPPORTED.has(lang.toLowerCase())) return <NotFoundPage />;
  return <>{children}</>;
}
