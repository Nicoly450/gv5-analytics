import { Component, useState } from "react";
import type { ReactNode } from "react";

import { Canvas } from "@react-three/fiber";

import { movimentoInicial } from "../../preferencias";

import { Ambiente, SimboloGV5 } from "./Simbolo3D";

const LOGO = <img src="/gv5-logo.jpg" alt="" />;

// Sem suporte a 3D, o login mostra a logo comum

class Protecao extends Component<
  { children: ReactNode },
  { falhou: boolean }
> {

  state = { falhou: false };

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  render() {
    return this.state.falhou ? LOGO : this.props.children;
  }
}

export default function PalcoLogin() {

  const [animar] = useState(movimentoInicial);

  return (
    <Protecao>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 34, position: [0, 0.8, 16] }}
        frameloop={animar ? "always" : "demand"}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ scene }) => {
          scene.environmentIntensity = 0.42;
        }}
        fallback={LOGO}
      >
        <Ambiente />
        <ambientLight intensity={0.15} />
        <directionalLight position={[5, 9, 10]} intensity={1.7} />
        <pointLight
          position={[-8, 4, -4]}
          intensity={130}
          color="#ef263b"
        />
        <SimboloGV5 animar={animar} />
      </Canvas>
    </Protecao>
  );
}
