import type { ReactNode } from "react";

export function ReviewArticle({ review, children }: { review: { title: string; body: string }; children?: ReactNode }) {
  return <article className="review-article panel"><p className="eyebrow">Обзор редакции</p><h2>{review.title}</h2><div className="review-body">{review.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>{children && <div className="review-footer">{children}</div>}</article>;
}
