/* Zentrale Größenlimits (Runde 45, Punkt 5; vereinheitlicht in Runde 49):
   MULT_MAX_FAKTOR begrenzt jeden einzelnen Faktor von berechneMultiplikation
   (und damit automatisch auch berechneDivision/-Quadratzahl/-Wurzel, die
   intern darauf aufbauen) sowie, seit Runde 49, JEDE Achse des interaktiven
   Malkreuzes (createAndockRasterUI) – unabhängig davon, ob eine Achse durch
   Ziehen, durch eine Rechnung oder durch einen Zufallsgenerator gefüllt
   wird. Die drei abgeleiteten Konstanten galten ursprünglich an ihrer
   jeweiligen Verwendungsstelle als eigener Zahlenwert und wurden in
   Runde 49 direkt an MULT_MAX_FAKTOR gekoppelt. */
export const MULT_MAX_FAKTOR = 8;
export const QE_MAX_HALFTE = MULT_MAX_FAKTOR - 1;
export const GE_BELEG_MALKREUZ_MAX = MULT_MAX_FAKTOR;
export const GE_WURZEL_MALKREUZ_MAX = MULT_MAX_FAKTOR;
