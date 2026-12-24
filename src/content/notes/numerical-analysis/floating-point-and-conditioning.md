---
title: "Floating-Point Arithmetic, Conditioning, and Cancellation"
date: "2026-12-24"
kind: note
source: "Trefethen & Bau / Winter Prep"
tags: [floating-point, conditioning, stability, python]
summary: "Fundamental floating-point rounding model, relative condition number of a problem, and why subtracting nearly equal quantities destroys precision."
---

Numerical algorithms sit between continuous mathematics and finite-precision hardware. Separating **conditioning** (a property of the *problem*) from **stability** (a property of the *algorithm*) is the core mental model of numerical analysis.

## 1. Fundamental Axiom of Floating-Point Arithmetic

In IEEE-754 double precision (`float64`), machine epsilon is $\eps_{\mathrm{mach}} = 2^{-53} \approx 1.11 \times 10^{-16}$ (half the distance between $1$ and the next representable floating-point number).

:::definition Floating-Point Model
For every real number $x$ in the normal range and every basic arithmetic operation $\circledast \in \{+, -, \times, /\}$, the rounded machine result satisfies
$$\fl(x) = x(1 + \delta), \qquad \fl(x \circledast y) = (x \circledast y)(1 + \delta)$$
for some $\delta \in \R$ with $\abs{\delta} \le \eps_{\mathrm{mach}}$.
:::

| Precision | Format | Significand bits | $\eps_{\mathrm{mach}}$ |
| :--- | :--- | :--- | :--- |
| Single | IEEE-754 `float32` | $24$ | $2^{-24} \approx 5.96 \times 10^{-8}$ |
| Double | IEEE-754 `float64` | $53$ | $2^{-53} \approx 1.11 \times 10^{-16}$ |

## 2. Relative Condition Number

A problem is a map $f : X \to Y$ between normed spaces. The **relative condition number** $\kappa(x)$ measures the worst-case amplification of relative input perturbations:

:::definition Relative Condition Number
$$\kappa(x) = \lim_{\delta \to 0^+} \sup_{\norm{\delta x} \le \delta} \frac{\norm{f(x + \delta x) - f(x)} / \norm{f(x)}}{\norm{\delta x} / \norm{x}}.$$
When $f : \R \to \R$ is differentiable with $f(x) \ne 0$, this simplifies to
$$\kappa(x) = \abs{\frac{x f'(x)}{f(x)}}.$$
:::

:::intuition
Roughly speaking, if $\kappa(x) \approx 10^k$, even an exact computation on rounded inputs can lose up to $k$ decimal digits of accuracy. No algorithm can beat an ill-conditioned problem—whereas an **unstable** algorithm can lose accuracy even when $\kappa(x) = \O(1)$.
:::

## 3. Catastrophic Cancellation in Action

Consider computing $f(x) = \sqrt{x + 1} - \sqrt{x}$ for large $x > 0$. Since
$$f'(x) = \frac{1}{2\sqrt{x+1}} - \frac{1}{2\sqrt{x}} = -\frac{\sqrt{x+1} - \sqrt{x}}{2\sqrt{x(x+1)}},$$
we have $\kappa(x) = \frac{x}{2\sqrt{x(x+1)}} < \frac{1}{2}$—the problem itself is **well-conditioned**.

Yet evaluating $\sqrt{x+1} - \sqrt{x}$ directly subtracts two nearly equal floats, wiping out leading significant digits. Rationalizing the numerator eliminates the subtraction:
$$\sqrt{x+1} - \sqrt{x} = \frac{1}{\sqrt{x+1} + \sqrt{x}}.$$

```python
import math

def naive(x: float) -> float:
    # Subtracts two nearly equal numbers -> catastrophic cancellation
    return math.sqrt(x + 1.0) - math.sqrt(x)

def stable(x: float) -> float:
    # Algebraically identical, numerically stable
    return 1.0 / (math.sqrt(x + 1.0) + math.sqrt(x))

for k in (6, 10, 14, 16):
    x = 10.0 ** k
    a, b = naive(x), stable(x)
    rel_err = abs(a - b) / b
    print(f"x=1e{k:<2d} | naive={a:.6e} | stable={b:.6e} | rel_err={rel_err:.2e}")
```

:::remark
At $x = 10^{16}$, `float64` cannot even distinguish $x + 1$ from $x$, so `naive(1e16)` returns `0.0` ($100\%$ relative error), while `stable(1e16)` stays accurate to full machine precision ($\approx 5 \times 10^{-9}$).
:::
