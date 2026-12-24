---
title: "Archimedean Property and Density of $\Q$ in $\R$"
date: "2026-12-18"
kind: proof
source: "Abbott, Understanding Analysis §1.4"
tags: [completeness, order, density]
summary: "Deriving the Archimedean Property directly from the Axiom of Completeness and proving that the rationals are dense in the real line."
---

We work from the field, order, and completeness axioms for $\R$. Every non-empty subset of $\R$ bounded above has a least upper bound (supremum) in $\R$.

:::theorem Archimedean Property
1. For every $x \in \R$, there exists $n \in \N$ such that $n > x$.
2. For every real number $y > 0$, there exists $n \in \N$ such that $0 < \frac{1}{n} < y$.
:::

:::proof
Suppose for the sake of contradiction that (1) fails. Then there exists $x \in \R$ such that $n \le x$ for all $n \in \N$, which means $\N$ is bounded above.

Since $\N$ is non-empty and bounded above, the Axiom of Completeness yields a supremum $\alpha = \sup \N \in \R$. Because $\alpha - 1 < \alpha$, the number $\alpha - 1$ is not an upper bound for $\N$. Hence there exists $m \in \N$ satisfying
$$\alpha - 1 < m.$$
Adding $1$ to both sides gives $\alpha < m + 1$. Since $m + 1 \in \N$, this contradicts $\alpha = \sup \N$. Therefore no upper bound for $\N$ exists, establishing (1).

For (2), let $y > 0$. Applying (1) to $x = 1/y \in \R$ yields $n \in \N$ with $n > 1/y$. Because $n > 0$ and $y > 0$, multiplying through by $y/n$ produces $0 < \frac{1}{n} < y$.
:::

:::theorem Density of $\Q$ in $\R$
For any two real numbers $a < b$, there exists a rational number $r \in \Q$ such that $a < r < b$.
:::

:::proof
Assume first that $a \ge 0$. Since $b - a > 0$, part (2) of the Archimedean Property provides $n \in \N$ such that
$$\frac{1}{n} < b - a, \qquad\text{or equivalently,}\qquad na + 1 < nb.$$

Consider the set $S = \{ k \in \N : k > na \}$. By part (1) of the Archimedean Property, $S$ is non-empty. By the Well-Ordering Principle, $S$ has a least element $m \in \N$. Then $m > na$, while minimality of $m$ implies $m - 1 \le na$. Combining this with $na + 1 < nb$ gives
$$na < m \le na + 1 < nb.$$
Dividing by $n > 0$, we obtain $a < \frac{m}{n} < b$, and $r = \frac{m}{n} \in \Q$ satisfies the claim.

If $a < 0 < b$, take $r = 0 \in \Q$. Finally, if $a < b \le 0$, then $0 \le -b < -a$; by the non-negative case there exists $q \in \Q$ with $-b < q < -a$, so $r = -q \in \Q$ satisfies $a < r < b$.
:::

:::remark
Notice that the entire argument rests on two ingredients: the Axiom of Completeness (to rule out $\N$ being bounded above) and the Well-Ordering Principle on $\N$ (to pin down the exact integer $m$ landing in $(na, nb)$).
:::
