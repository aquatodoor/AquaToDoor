/**
 * Scena de sus: bidonul de 9 L așezat pe o piatră udă, în apă limpede puțin
 * adâncă, dimineața. Aceeași scenă, trei cadre: două late (2:1 și 4:1, cu
 * stânga liberă pentru titlu) și unul 4:5 pentru telefon. Compoziția pe
 * verticală e aceeași, deci o fereastră mai îngustă decât cadrul taie numai apă.
 */
import { BufferAttribute, BufferGeometry, Mesh, Scene, SRGBColorSpace, TextureLoader } from "three";
import { PhysicalCamera } from "three-gpu-pathtracer/src/objects/PhysicalCamera.js";
import { geometrieApa, inaltimeApa } from "../../../lib/3d/apa";
import { asazaCamera, esteLat } from "../../../lib/3d/camera-erou";
import { creeazaBidon } from "../../../lib/3d/bidon";
import { apa, picatura } from "../../../lib/3d/materiale";
import { picaturi } from "../../../lib/3d/picaturi";
import { CADRE_PE_SECUNDA, CADRU_FOTO } from "../../../lib/3d/secventa";
import { geometriePicaturi, stropire } from "../../../lib/3d/strop";
import { culoare } from "../../../lib/3d/materiale";
import { cer, directie } from "./cer";
import { aseaza, fund, incarcaPietre, piatra, udata } from "./natura";

/** Momentul simulării pe care îl arată fotografia statică: șuvițele sus, abia rupându-se. */
export const MOMENT_FOTO = CADRU_FOTO / CADRE_PE_SECUNDA;

export async function erou(raport: number, { moment: t = MOMENT_FOTO, plat = false }: { moment?: number; plat?: boolean } = {}) {
  const lat = esteLat(raport);
  const scene = new Scene();
  const soare = { azimut: 48, inaltime: 21, tarie: 68, raza: 2.6, nuanta: [0.82, 0.56] as [number, number] };

  const mare = await incarcaPietre("namaqualand_boulder_05");

  // lespedea
  const lespede = piatra(mare[0], udata(mare[0].material, { ton: 0.66, rece: 0.5 }), { latime: 5.4, y: -0.74, rotire: 0.5, turtire: 0.95 });
  const cota = aseaza(lespede);
  scene.add(lespede);

  const baza = cota - 0.012;
  const eticheta = await new TextureLoader().loadAsync("/cache/etichete/eticheta-9-erou.png");
  eticheta.colorSpace = SRGBColorSpace;
  eticheta.anisotropy = 8;
  const bidon = creeazaBidon({ textura: eticheta });
  bidon.position.y = baza;
  bidon.rotation.y = -0.12;
  scene.add(bidon);

  // stropi mărunți pe piatra udă
  scene.add(
    new Mesh(
      picaturi(lespede.geometry.clone().applyMatrix4(lespede.matrixWorld), {
        numar: 900,
        marime: 0.012,
        samanta: 23,
        dare: false,
        accepta: (p, n) => n.y > 0.55 && p.y > 0.04 && Math.hypot(p.x, p.z) > 1.45 && p.z > -0.6,
      }),
      picatura(),
    ),
  );

  const suprafata = inaltimeApa({
    // apă aproape liniștită în față, ca piatra și bidonul să se oglindească
    vant: 0.0055,
    inele: [
      { x: 0, z: 0, raza: 2.3, amplitudine: 0.012, lungime: 0.55, intindere: 1.3 },
      { x: -2.5, z: -0.9, raza: 0.6, amplitudine: 0.022, lungime: 0.4, intindere: 1 },
      { x: 2.45, z: -0.2, raza: 0.45, amplitudine: 0.016, lungime: 0.33, intindere: 0.9 },
    ],
  });
  const oglinda = new Mesh(geometrieApa(suprafata), apa(2.4));
  scene.add(oglinda);
  const pamant = await fund({ soare: directie(soare.azimut, soare.inaltime), plat });
  scene.add(pamant);

  // coroane inegale în spatele lespezii și stropi mici unde apa lovește piatra;
  // pe telefon stau mai aproape, ca să nu fie tăiate de margini. Pe cadrele late
  // coroana din stânga e strânsă în partea de afară: acolo stă textul. Grupul 0
  // este stropul din stânga, grupul 1 cel din dreapta: se animă separat
  const coroane = [
      lat
        ? { grup: 0, x: -2.15, z: -1.0, raza: 0.64, inaltime: 2.65, fusta: 0.8, limbi: 4, evazare: 0.3, stropi: 170, vant: Math.PI * 1.04 }
        : { grup: 0, x: -2.16, z: -1.0, raza: 0.72, inaltime: 2.35, fusta: 0.8, limbi: 4, evazare: 0.34, stropi: 180, vant: Math.PI * 0.98 },
      { grup: 1, x: lat ? 2.65 : 2.45, z: -0.3, raza: 0.52, inaltime: lat ? 2.1 : 1.9, fusta: 0.7, limbi: 3, evazare: 0.38, stropi: 130, vant: 0.15 },
  ];
  // unde izbucnește fiecare parte: scena animată trimite întâi un val într-acolo
  const centre = coroane.map((c) => [c.x, c.z]);
  const improscare = stropire(
    coroane,
    {
      accepta: (p) => !lat || p.x > -3.1,
      // în spatele bidonului apa s-ar vedea prin plastic ca un tub de sticlă
      ocupat: (p) => p.x > -1.42 && p.x < 1.3 && p.y > 0.75 && p.z < 0.4,
    },
  );
  const material = picatura();
  const gol = new BufferGeometry();
  gol.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
  gol.setAttribute("normal", new BufferAttribute(new Float32Array(9), 3));
  // pentru fiecare grup, pânza și picăturile; geometria se schimbă de la un moment la altul
  const stropii = [0, 1].map(() => [new Mesh(gol, material), new Mesh(gol, material)] as const);
  for (const plase of stropii) scene.add(...plase);

  /** Aduce stropii în starea de la momentul `t` al simulării. */
  const stropiLa = (t: number, pas?: number) => {
    improscare.laMomentul(t, { pas }).forEach((parte, grup) => {
      const [panze, picaturi] = stropii[grup];
      for (const [mesh, geometrie] of [
        [panze, parte.panze],
        [picaturi, geometriePicaturi(parte.picaturi)],
      ] as const) {
        if (mesh.geometry !== gol) mesh.geometry.dispose();
        mesh.geometry = geometrie ?? gol;
        mesh.visible = Boolean(geometrie);
      }
    });
  };
  stropiLa(t);

  const mediu = await cer({
    soare,
    // cer senin de dimineață: cald la orizont, tot mai albastru în sus
    culori: [culoare("nisip", 0.6), culoare("apa-lumina", 0.12), culoare("primary", 0.34)],
    orizont: 1.12,
    zenit: 0.74,
    panouri: [
      // lumina principală, moale, din stânga față
      { azimut: -128, inaltime: 24, latime: 24, adancime: 30, tarie: 2.6, moale: 14 },
      // muchie luminoasă în dreapta
      { azimut: 104, inaltime: 14, latime: 5, adancime: 26, tarie: 4.6, moale: 3, culoare: culoare("accent", 0.62) },
      { azimut: -78, inaltime: 12, latime: 4, adancime: 22, tarie: 3, moale: 3 },
      // steaguri întunecate: conturează marginile plasticului pe fond deschis
      { azimut: 62, inaltime: 4, latime: 11, adancime: 16, tarie: 0.16, moale: 8 },
      { azimut: -70, inaltime: 4, latime: 9, adancime: 16, tarie: 0.2, moale: 8 },
    ],
  });
  scene.environment = mediu;
  scene.background = mediu;

  // obiectiv lung, aproape orizontal: verticalele rămân drepte
  const camera = new PhysicalCamera();
  const { focalizare } = asazaCamera(camera, raport, baza);
  camera.focusDistance = focalizare;
  camera.bokehSize = 240;
  camera.apertureBlades = 9;

  return {
    scene,
    camera,
    expunere: 1.08,
    // ce trebuie scenei animate: cota, picăturile și ce este fiecare plasă
    straturi: {
      baza,
      apa: oglinda,
      produs: [lespede, bidon],
      stropi: stropii,
      stropiLa,
      centre,
      caderi: improscare.caderi,
      lumina: pamant.userData.lumina as { date: Float32Array; marime: number; latura: number },
    },
  };
}
