import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <span>LeetLens</span>
        <span className="site-footer__note">
          Problem statements and examples are from LeetCode. All rights belong to LeetCode.{" "}
          <Link href="/about">About</Link>
        </span>
      </div>
    </footer>
  );
}
