import { redirect } from "next/navigation";

export default function ProductDetailRedirectPage() {
  redirect("/products");
}
