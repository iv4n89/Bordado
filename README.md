# Puntadas

App para **aprender bordado a mano libre**, sin conexión: los puntos explicados paso a paso con animaciones, y prácticas guiadas sobre dibujos sencillos.

## Qué hace

- **Antes de empezar**: material mínimo, montar el bastidor, cortar y separar hebras, empezar sin nudo (método del lazo, nudo de desperdicio), rematar, tensión y cómo deshacer.
- **Puntos** (14, de fácil a difícil): hilván, lanzado, atrás, tallo, partido, cadeneta, margarita, mosca, pluma, satén, espina de pez, largas y cortas (degradados), nudo francés y nudo de bullion. Cada uno con una animación paso a paso: agujeros numerados, por dónde sale y entra la aguja, el hilo por delante y por detrás. También trucos y errores típicos.
- **Prácticas guiadas**: *Flor silvestre* (6 pasos), *Corona de hojas* (4 pasos: círculo en tallo, margaritas repartidas, grupos de nudos) y *Montañas y lago* (5 pasos: hilván, partido, atrás fino y satén en círculo y picos). En cada paso se resalta la parte a bordar, con el punto, el color DMC, las hebras, dónde empezar, la dirección (o el orden y la inclinación de las puntadas) y la animación del punto en ese color. El progreso se guarda.
- **Mis patrones**: sube un PDF o una imagen y la app, sin conexión, lo analiza y propone cómo bordarlo:
  - detecta el fondo, los colores (k-means en Lab) y las zonas, separando las líneas finas de los rellenos y limpiando el antialias;
  - sugiere el punto por el tamaño real de cada zona (nudos, líneas en atrás/tallo/cadeneta, rellenos en satén, espina de pez o largas y cortas), el DMC más parecido (CIEDE2000), las hebras, la dirección, el orden y cuánto hilo;
  - todo se puede cambiar: punto, color, hebras, orden, zonas que no se bordan; en dibujos solo de líneas se toca dentro de un contorno para rellenarlo;
  - después se borda con la misma guía paso a paso que las prácticas, y se calca o imprime a tamaño real.
- **Pasar el dibujo a la tela**: PDF a tamaño real (6, 8 o 10 cm) con regla de comprobación y bastidor de referencia, o calco directo sobre la pantalla calibrándola con una tarjeta.

Todo se guarda en el teléfono. La app no pide permiso de Internet.

## Instalar en Android

Descarga el APK de la última release: `https://github.com/iv4n89/Bordado/releases/latest/download/puntadas.apk`

## Desarrollo

```bash
npm install
npm run dev        # navegador
npm test           # vitest
npm run build:android   # web + cap sync
```

- React 19 + Vite + Tailwind 4 + react-router, Capacitor 7 para Android.
- `src/stitches/`: modelo de animaciones (`frames()`: cada `up`/`down` es la aguja saliendo o entrando) y la biblioteca de puntos.
- `src/practice/`: prácticas. Los dibujos se definen en un lienzo de 200 × 200 = 10 cm, así sirven tanto para la pantalla como para el PDF.
- El workflow `.github/workflows/android.yml` compila el APK en cada push a `main`. Con los secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD` lo firma y lo publica como release.

## Más adelante

Analizar tus propios patrones (PDF o imagen) y proponer los pasos: qué punto, color, hebras y dirección para cada parte.
