import {
  Component,
  useEffect,
  useMemo,
  useRef,
} from "react";

import type { ReactNode } from "react";

import { Canvas, useFrame } from "@react-three/fiber";

import {
  CanvasTexture,
  MathUtils,
  SplineCurve,
  SRGBColorSpace,
  Vector2,
} from "three";

import type { Group } from "three";

import { Ambiente, SimboloGV5 } from "../3d/Simbolo3D";

import {
  mesesFinanceiros,
  metasEmpresa,
  nomeMes,
  numero,
  vezes,
} from "./dadosTV";

import type { Area, DadosTV } from "./dadosTV";

const VERMELHO = "#ef263b";
const VERDE = "#12b981";
const GRAFITE = "#5b5b64";
const CLARO = "#f4f4f5";
const SUAVE = "#b4b4bd";

type Cena = { dados: DadosTV; animar: boolean };


// ==========================================
// PEÇAS COMPARTILHADAS
// ==========================================

// Câmera: chega em movimento e enquadra a cena em qualquer proporção

function CameraCinema({
  largura,
  altura,
  centro,
  elevacao = 0.2,
  animar,
}: {
  largura: number;
  altura: number;
  centro: number;
  elevacao?: number;
  animar: boolean;
}) {

  const chegada = useRef(0);
  const tempo = useRef(0);

  useFrame(({ camera, size }, delta) => {

    const passo = Math.min(delta, 0.05);

    chegada.current = animar
      ? MathUtils.damp(chegada.current, 1, 1.9, passo)
      : 1;

    if (animar) tempo.current += passo;

    const falta = 1 - chegada.current;
    const meia = Math.tan(MathUtils.degToRad(17));
    const proporcao = size.width / Math.max(1, size.height);

    const distancia = Math.max(
      altura / 2 / meia,
      largura / 2 / (meia * proporcao)
    ) * 1.08 * (1 + falta * 0.55) + 1;

    const angulo =
      Math.sin(tempo.current * 0.22) * 0.16 - falta * 0.85;

    const subida = elevacao + falta * 0.35;

    camera.position.set(
      Math.sin(angulo) * distancia,
      centro + Math.sin(subida) * distancia,
      Math.cos(angulo) * distancia
    );

    camera.lookAt(0, centro, 0);

  });

  return null;
}


// Texto dentro da cena

function Rotulo({
  texto,
  posicao,
  tamanho = 0.42,
  cor = CLARO,
  peso = 650,
  ancora = 0.5,
}: {
  texto: string;
  posicao: [number, number, number];
  tamanho?: number;
  cor?: string;
  peso?: number;
  ancora?: number;
}) {

  const linhas = texto.split("\n");

  const { textura, proporcao } = useMemo(() => {

    const partes = texto.split("\n");
    const canvas = document.createElement("canvas");
    const contexto = canvas.getContext("2d");
    const fonte = `${peso} 64px Inter, "Segoe UI", Arial, sans-serif`;

    let maior = 64;

    if (contexto) {
      contexto.font = fonte;
      maior = Math.max(
        ...partes.map((p) => contexto.measureText(p).width)
      );
    }

    canvas.width = Math.ceil(maior) + 28;
    canvas.height = partes.length * 80;

    if (contexto) {

      contexto.font = fonte;
      contexto.fillStyle = cor;
      contexto.textAlign = "center";
      contexto.textBaseline = "middle";

      // Contorno escuro: legível sobre qualquer cor
      contexto.lineJoin = "round";
      contexto.lineWidth = 12;
      contexto.strokeStyle = "rgba(8, 8, 10, 0.85)";

      partes.forEach((parte, i) => {
        contexto.strokeText(parte, canvas.width / 2, 42 + i * 80);
        contexto.fillText(parte, canvas.width / 2, 42 + i * 80);
      });
    }

    const nova = new CanvasTexture(canvas);
    nova.colorSpace = SRGBColorSpace;

    return {
      textura: nova,
      proporcao: canvas.width / canvas.height,
    };

  }, [texto, cor, peso]);

  useEffect(() => () => textura.dispose(), [textura]);

  const altura = tamanho * linhas.length;

  return (
    <sprite
      position={posicao}
      scale={[altura * proporcao, altura, 1]}
      center={new Vector2(ancora, 0.5)}
      renderOrder={10}
    >
      <spriteMaterial
        map={textura}
        transparent
        depthTest={false}
        toneMapped={false}
      />
    </sprite>
  );
}


// Faz o conteúdo crescer a partir da base

function Crescer({
  children,
  atraso = 0,
  animar,
}: {
  children: ReactNode;
  atraso?: number;
  animar: boolean;
}) {

  const grupo = useRef<Group>(null);
  const espera = useRef(atraso);

  useFrame((_, delta) => {

    if (!grupo.current) return;

    if (!animar) {
      grupo.current.scale.y = 1;
      return;
    }

    const passo = Math.min(delta, 0.05);

    if (espera.current > 0) {
      espera.current -= passo;
      return;
    }

    grupo.current.scale.y = MathUtils.damp(
      grupo.current.scale.y, 1, 3.2, passo
    );

  });

  return (
    <group ref={grupo} scale={[1, animar ? 0.001 : 1, 1]}>
      {children}
    </group>
  );
}


// Bloco com altura proporcional ao valor

function Bloco({
  x = 0,
  base = 0,
  altura,
  largura,
  cor,
}: {
  x?: number;
  base?: number;
  altura: number;
  largura: number;
  cor: string;
}) {

  if (altura <= 0) return null;

  return (
    <mesh
      position={[x, base + altura / 2, 0]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[largura, altura, largura]} />
      <meshStandardMaterial
        color={cor}
        metalness={0.45}
        roughness={0.3}
        emissive={cor}
        emissiveIntensity={0.16}
      />
    </mesh>
  );
}


// Plataforma escura com borda iluminada

function Plataforma({ largura }: { largura: number }) {

  return (
    <group>
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[largura, 0.24, 3]} />
        <meshStandardMaterial
          color="#17171b"
          metalness={0.75}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, -0.02, 1.505]}>
        <boxGeometry args={[largura, 0.03, 0.01]} />
        <meshBasicMaterial color={VERMELHO} toneMapped={false} />
      </mesh>
    </group>
  );
}

const ESTUDIO = (
  <>
    <ambientLight intensity={0.15} />
    <directionalLight
      position={[5, 11, 9]}
      intensity={1.5}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-12}
      shadow-camera-right={12}
      shadow-camera-top={12}
      shadow-camera-bottom={-6}
      shadow-bias={-0.0005}
    />
    <pointLight
      position={[-8, 5, -4]}
      intensity={120}
      color={VERMELHO}
    />
  </>
);


// ==========================================
// AMBIENTES
// ==========================================

// Executivo: o símbolo da GV5 em metal

function CenaExecutiva({ animar }: Cena) {

  return (
    <>
      <CameraCinema
        largura={9.5}
        altura={12}
        centro={0}
        elevacao={0.06}
        animar={animar}
      />
      <SimboloGV5 animar={animar} />
    </>
  );
}


// Financeiro: linha do tempo de faturado e recebido

function CenaFinanceira({ dados, animar }: Cena) {

  const meses = mesesFinanceiros(dados);

  // O recebido por competência não vem na evolução mensal;
  // é somado a partir das mensalidades pagas.
  const recebido = new Map<string, number>();

  for (const m of dados.financeiro.mensalidades) {
    if (m.status === "pago") {
      recebido.set(
        m.competencia,
        (recebido.get(m.competencia) ?? 0) + Number(m.total)
      );
    }
  }

  const maior = Math.max(1, ...meses.map((m) => Number(m.faturamento)));
  const largura = meses.length * 1.5;

  return (
    <>
      <CameraCinema
        largura={largura + 0.8}
        altura={6.4}
        centro={1.9}
        elevacao={0.2}
        animar={animar}
      />
      <Plataforma largura={largura + 0.4} />

      {meses.map((m, i) => {

        const x = (i - (meses.length - 1) / 2) * 1.5;
        const total = Number(m.faturamento);
        const h = total / maior * 4;
        const r = (recebido.get(m.mes) ?? 0) / maior * 4;

        return (
          <group key={m.mes} position={[x, 0, 0]}>
            <Crescer atraso={i * 0.07} animar={animar}>
              <Bloco x={-0.29} altura={h} largura={0.52} cor={VERMELHO} />
              <Bloco x={0.29} altura={r} largura={0.52} cor={VERDE} />
            </Crescer>
            <Rotulo
              texto={`${numero(total / 1000)} mil`}
              posicao={[0, h + 0.34, 0]}
              tamanho={0.36}
            />
            <Rotulo
              texto={nomeMes(m.mes)}
              posicao={[0, -0.55, 1.5]}
              tamanho={0.34}
              cor={SUAVE}
              peso={500}
            />
          </group>
        );
      })}
    </>
  );
}


// Comercial: etapas do funil

function CenaComercial({ dados, animar }: Cena) {

  const etapas = dados.gargalos.etapas;
  const maior = Math.max(1, ...etapas.map((e) => Number(e.quantidade)));
  const largura = etapas.length * 1.9;

  const cor = (tipo: string) =>
    tipo === "ganha" ? VERDE : tipo === "perdida" ? GRAFITE : VERMELHO;

  return (
    <>
      <CameraCinema
        largura={largura + 0.6}
        altura={6.8}
        centro={1.7}
        elevacao={0.26}
        animar={animar}
      />
      <Plataforma largura={largura + 0.3} />

      {etapas.map((e, i) => {

        const h = Number(e.quantidade) / maior * 4;

        return (
          <group
            key={e.id}
            position={[(i - (etapas.length - 1) / 2) * 1.9, 0, 0]}
          >
            <Crescer atraso={i * 0.12} animar={animar}>
              <Bloco altura={h} largura={1.15} cor={cor(e.tipo)} />
            </Crescer>
            <Rotulo
              texto={numero(e.quantidade)}
              posicao={[0, h + 0.45, 0]}
              tamanho={0.6}
            />
            <Rotulo
              texto={e.etapa.replace(" ", "\n")}
              posicao={[0, -0.75, 1.5]}
              tamanho={0.36}
              cor={SUAVE}
              peso={500}
            />
          </group>
        );
      })}
    </>
  );
}


// Marketing: retorno de cada plataforma, com a linha do investimento

function CenaMarketing({ dados, animar }: Cena) {

  const canais = dados.plataformas;
  const maior = Math.max(1, ...canais.map((p) => Number(p.roas ?? 0)));
  const largura = Math.max(6, canais.length * 2.7);

  return (
    <>
      <CameraCinema
        largura={largura + 1}
        altura={6.8}
        centro={1.8}
        elevacao={0.3}
        animar={animar}
      />

      {canais.map((p, i) => {

        const roas = Number(p.roas ?? 0);
        const h = roas / maior * 4;

        return (
          <group
            key={p.plataforma}
            position={[(i - (canais.length - 1) / 2) * 2.7, 0, 0]}
          >
            <mesh position={[0, -0.12, 0]} receiveShadow>
              <cylinderGeometry args={[1.2, 1.28, 0.24, 64]} />
              <meshStandardMaterial
                color="#17171b"
                metalness={0.75}
                roughness={0.35}
              />
            </mesh>

            {h > 0 && (
              <Crescer atraso={i * 0.18} animar={animar}>
                <mesh position={[0, h / 2, 0]} castShadow>
                  <cylinderGeometry args={[0.78, 0.78, h, 64]} />
                  <meshStandardMaterial
                    color={VERMELHO}
                    metalness={0.6}
                    roughness={0.26}
                    emissive={VERMELHO}
                    emissiveIntensity={0.12}
                  />
                </mesh>
              </Crescer>
            )}

            {/* Altura em que a receita iguala o investimento */}
            <mesh
              position={[0, 1 / maior * 4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.95, 0.025, 8, 80]} />
              <meshBasicMaterial color={CLARO} toneMapped={false} />
            </mesh>

            <Rotulo
              texto={vezes(p.roas === null ? null : roas)}
              posicao={[0, h + 0.5, 0]}
              tamanho={0.62}
            />
            <Rotulo
              texto={p.plataforma}
              posicao={[0, -0.75, 1.2]}
              tamanho={0.42}
              cor={SUAVE}
              peso={500}
            />
          </group>
        );
      })}
    </>
  );
}


// Metas: anéis que se completam conforme o realizado

function CenaMetas({ dados, animar }: Cena) {

  const metas = metasEmpresa(dados);

  return (
    <>
      <CameraCinema
        largura={8.4}
        altura={8.2}
        centro={0}
        elevacao={0.05}
        animar={animar}
      />

      {metas.map((m, i) => {

        const raio = 3.7 - i * 0.78;
        const arco =
          Math.min(m.percentual, 100) / 100 * Math.PI * 2;
        const cor = m.percentual >= 100 ? VERDE : VERMELHO;

        return (
          <group key={m.nome}>
            <mesh position={[0, 0, -0.05]}>
              <torusGeometry args={[raio, 0.2, 20, 140]} />
              <meshStandardMaterial
                color="#26262c"
                metalness={0.7}
                roughness={0.4}
              />
            </mesh>

            {arco > 0 && (
              <mesh
                position={[0, 0, 0.06]}
                rotation={[0, 0, Math.PI / 2 - arco]}
              >
                <torusGeometry args={[raio, 0.24, 24, 140, arco]} />
                <meshStandardMaterial
                  color={cor}
                  metalness={0.5}
                  roughness={0.25}
                  emissive={cor}
                  emissiveIntensity={0.2}
                />
              </mesh>
            )}

            <Rotulo
              texto={m.nome}
              posicao={[-0.2, raio, 0.4]}
              tamanho={0.34}
              ancora={1}
            />
          </group>
        );
      })}
    </>
  );
}


// Produtividade: tarefas de cada pessoa empilhadas por situação

function CenaProdutividade({ dados, animar }: Cena) {

  const equipe = dados.produtividade.slice(0, 8);
  const maior = Math.max(1, ...equipe.map((p) => p.total));
  const largura = Math.max(6, equipe.length * 2.1);

  return (
    <>
      <CameraCinema
        largura={largura + 0.8}
        altura={6.8}
        centro={1.8}
        elevacao={0.24}
        animar={animar}
      />
      <Plataforma largura={largura} />

      {equipe.map((p, i) => {

        const escala = 4 / maior;
        const feitas = p.concluidas * escala;
        const noPrazo = (p.abertas - p.atrasadas) * escala;
        const atrasadas = p.atrasadas * escala;

        return (
          <group
            key={p.responsavel}
            position={[(i - (equipe.length - 1) / 2) * 2.1, 0, 0]}
          >
            <Crescer atraso={i * 0.14} animar={animar}>
              <Bloco altura={feitas} largura={1.1} cor={VERDE} />
              <Bloco
                base={feitas}
                altura={noPrazo}
                largura={1.1}
                cor={GRAFITE}
              />
              <Bloco
                base={feitas + noPrazo}
                altura={atrasadas}
                largura={1.1}
                cor={VERMELHO}
              />
            </Crescer>
            <Rotulo
              texto={numero(p.total)}
              posicao={[0, p.total * escala + 0.42, 0]}
              tamanho={0.55}
            />
            <Rotulo
              texto={p.responsavel.replace(" ", "\n")}
              posicao={[0, -0.75, 1.5]}
              tamanho={0.36}
              cor={SUAVE}
              peso={500}
            />
          </group>
        );
      })}
    </>
  );
}


// Destaques: troféu

const curva = (pontos: number[][]) =>
  new SplineCurve(
    pontos.map(([x, y]) => new Vector2(x, y))
  ).getPoints(40);

const PERFIL_TACA = [
  new Vector2(0, 0),
  new Vector2(0.95, 0),
  new Vector2(0.95, 0.16),
  ...curva([
    [0.93, 0.2], [0.4, 0.4], [0.2, 0.8], [0.2, 1.3],
    [0.5, 1.62], [1.12, 2.1], [1.42, 2.8], [1.55, 3.7],
  ]),
  ...curva([
    [1.47, 3.7], [1.34, 2.85], [1.02, 2.2], [0, 1.85],
  ]),
];

function CenaDestaques({ animar }: Cena) {

  const taca = useRef<Group>(null);

  useFrame((_, delta) => {
    if (animar && taca.current) {
      taca.current.rotation.y += Math.min(delta, 0.05) * 0.35;
    }
  });

  return (
    <>
      <CameraCinema
        largura={6}
        altura={6.6}
        centro={1.5}
        elevacao={0.16}
        animar={animar}
      />

      <mesh position={[0, -0.55, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.5, 1.7, 1.1, 8]} />
        <meshStandardMaterial
          color="#1b1b20"
          metalness={0.8}
          roughness={0.3}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.42, 0.02, 8, 80]} />
        <meshBasicMaterial color={VERMELHO} toneMapped={false} />
      </mesh>

      <group ref={taca}>
        <mesh castShadow>
          <latheGeometry args={[PERFIL_TACA, 72]} />
          <meshStandardMaterial
            color="#e01f33"
            metalness={0.85}
            roughness={0.2}
            emissive="#7a0c18"
            emissiveIntensity={0.3}
            side={2}
          />
        </mesh>
        {[1, -1].map((lado) => (
          <mesh
            key={lado}
            position={[lado * 1.42, 2.95, 0]}
            rotation={[0, 0, lado > 0 ? -Math.PI / 2 : Math.PI / 2]}
          >
            <torusGeometry args={[0.55, 0.09, 16, 48, Math.PI]} />
            <meshStandardMaterial
              color="#d4d4d8"
              metalness={0.95}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}


// ==========================================
// PALCO
// ==========================================

const CENAS: Record<Area, (props: Cena) => ReactNode> = {
  executivo: CenaExecutiva,
  financeiro: CenaFinanceira,
  comercial: CenaComercial,
  marketing: CenaMarketing,
  metas: CenaMetas,
  produtividade: CenaProdutividade,
  destaques: CenaDestaques,
};

const SEM_3D = (
  <p className="tv-sem3d">
    Visualização 3D indisponível neste dispositivo.
    Consulte os indicadores da tela.
  </p>
);

class Protecao3D extends Component<
  { children: ReactNode },
  { falhou: boolean }
> {

  state = { falhou: false };

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  render() {
    return this.state.falhou ? SEM_3D : this.props.children;
  }
}

export default function Palco3D({
  area,
  dados,
  animar,
  descricao,
}: Cena & { area: Area; descricao: string }) {

  const CenaAtual = CENAS[area];

  return (
    <div className="tv-cena" role="img" aria-label={descricao}>
      <Protecao3D>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{ fov: 34, position: [0, 3, 18] }}
          frameloop={animar ? "always" : "demand"}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ scene }) => {
            scene.environmentIntensity = 0.42;
          }}
          fallback={SEM_3D}
        >
          <Ambiente />
          {ESTUDIO}
          <CenaAtual key={area} dados={dados} animar={animar} />
        </Canvas>
      </Protecao3D>
    </div>
  );
}
