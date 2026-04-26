import Link from "next/link";

export default function NotFound() {
  return (
    <div className="paper-note p-10 text-center">
      <p className="text-xs uppercase tracking-[0.28em] text-black/42">404</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.05em]">页面不存在</h1>
      <p className="mx-auto mt-4 max-w-xl text-[14px] leading-7 text-black/62">
        当前骨架已经收敛为轻量版结构，如果你是从旧导航点进来的，可以回到项目页继续推进开发。
      </p>
      <div className="mt-6">
        <Link href="/" className="border border-black bg-black px-5 py-3 text-sm text-white">
          返回总览
        </Link>
      </div>
    </div>
  );
}
