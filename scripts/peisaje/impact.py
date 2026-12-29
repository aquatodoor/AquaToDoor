"""Unde atinge apa simulată suprafața ochiului: sim/m*.npz -> impact.npz, citit de izvor.py."""
import numpy as np

X0, X1, Y0, Y1 = -0.6, 1.3, 1.2, 2.6
H = np.zeros((95, 70))
cadre = range(62, 158, 4)
for t in cadre:
    v = np.load(f"sim/m{t:04d}.npz")["v"]
    k = (v[:, 2] > -0.02) & (v[:, 2] < 0.05)
    h, _, _ = np.histogram2d(v[k, 0], v[k, 1], bins=H.shape, range=((X0, X1), (Y0, Y1)))
    H += np.minimum(h, 40)
np.savez("impact.npz", H=H / len(cadre), ex=(X0, X1, Y0, Y1))
