import { useEffect, useMemo, useRef } from "react";

import { useFrame, useThree } from "@react-three/fiber";

import {
  PMREMGenerator,
  Shape,
  Vector2,
} from "three";

import type { Group } from "three";

import {
  RoomEnvironment,
} from "three/examples/jsm/environments/RoomEnvironment.js";

const VERMELHO = "#ef263b";


// Reflexos de estúdio, que dão aparência de metal

export function Ambiente() {

  const gl = useThree((estado) => estado.gl);

  const mapa = useMemo(() => {

    const gerador = new PMREMGenerator(gl);
    const alvo = gerador.fromScene(new RoomEnvironment(), 0.04);

    gerador.dispose();

    return alvo;

  }, [gl]);

  useEffect(() => () => mapa.dispose(), [mapa]);

  return (
    <primitive
      object={mapa.texture}
      attach="environment"
    />
  );
}


// Símbolo da GV5, desenhado a partir da logo e extrudado em metal

function forma(pontos: number[][]) {

  return new Shape(
    pontos.map(([x, y]) =>
      new Vector2((x - 557) / 100, (545 - y) / 100)
    )
  );
}

const SIMBOLO = [
  forma([
    [442, 240], [755, 240], [657, 340], [447, 340],
    [447, 422], [332, 537], [332, 349],
  ]),
  forma([
    [551, 424], [678, 424], [782, 528], [782, 744],
    [679, 848], [441, 848], [336, 744], [336, 653],
    [399, 591], [573, 591], [483, 681], [441, 681],
    [441, 746], [640, 746], [664, 722], [664, 548],
    [640, 524], [451, 524],
  ]),
];

export function SimboloGV5({ animar }: { animar: boolean }) {

  const simbolo = useRef<Group>(null);
  const orbita = useRef<Group>(null);

  useFrame((_, delta) => {

    if (!animar) return;

    if (simbolo.current) {

      // Gira devagar de frente e rápido de costas, onde a marca
      // apareceria invertida
      const giro = simbolo.current.rotation;
      const costas = (1 - Math.cos(giro.y)) / 2;

      giro.y += Math.min(delta, 0.05) * (0.35 + costas * 3.2);
    }

    if (orbita.current) {
      orbita.current.rotation.z += Math.min(delta, 0.05) * 0.12;
    }

  });

  return (
    <>
      <group ref={simbolo} rotation={[0, animar ? 0 : -0.35, 0]}>
        <mesh position={[0, 0, -0.45]} castShadow>
          <extrudeGeometry
            args={[SIMBOLO, {
              depth: 0.9,
              bevelEnabled: true,
              bevelSize: 0.05,
              bevelThickness: 0.07,
              bevelSegments: 4,
            }]}
          />
          <meshStandardMaterial
            color="#e01f33"
            metalness={0.72}
            roughness={0.24}
            emissive="#7a0c18"
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>

      <group rotation={[1.25, 0.18, 0]}>
        <group ref={orbita}>
          <mesh>
            <torusGeometry args={[4.15, 0.018, 8, 160]} />
            <meshBasicMaterial color={VERMELHO} toneMapped={false} />
          </mesh>
          <mesh>
            <torusGeometry args={[3.7, 0.04, 8, 120, 2.2]} />
            <meshStandardMaterial
              color="#d4d4d8"
              metalness={0.95}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>
    </>
  );
}
