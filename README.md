# Pedalboard de Papel

[Abra o app no GitHub Pages](https://leoportogtr86.github.io/pedalboard-de-papel/).

Monte um diagrama de cadeia de guitarra e acompanhe a rota do sinal, da guitarra à caixa. O app não reproduz áudio, controla equipamentos ou verifica compatibilidade elétrica. Não é um guia de ligações físicas.

## Experimente

1. Compare **Entrada do amp** com **Loop serial**.
2. Em **Seguir sinal**, acompanhe o percurso pelo diagrama e pela lista. Toque numa etapa da lista para realçar seu equipamento.
3. Adicione cartões e arraste de uma saída para uma entrada, ou use os campos **Origem** e **Destino** com **Conectar**.
4. Selecione um equipamento ou cabo para renomear, trocar o modo do amp ou remover. O nome é aplicado ao sair do campo ou pressionar Enter.
5. Use **Exportar** para baixar a bancada em JSON. **Importar** restaura uma exportação válida. O site não guarda a montagem entre recargas, não transmite os arquivos e não exige conta.

O loop ligado envia o resultado do pré pelo **SEND** e espera a volta pelo **RETURN** antes da potência. Desligado, o pré segue direto para a potência. Um caminho funciona sem depender de regras de gosto sobre a ordem dos pedais. O MVP usa uma guitarra, até 30 equipamentos e um cabo por porta; não há divisão de sinal nem estéreo.

## Rodar localmente

Requisitos: Node.js 22.12+ e npm.

```bash
npm ci
npm run dev
npm test
npm run build
```

O build estático em `dist/` usa URLs relativas. O workflow em `.github/workflows/pages.yml` testa cada PR e publica a branch `main` no GitHub Pages quando a fonte está configurada como **GitHub Actions**.

## Código

- `src/domain`: equipamentos, portas, validação dos cabos e percurso. A identificação de ciclos usa as portas e os dois estágios do amp, não só os cartões.
- `src/application`: montagens de exemplo.
- `src/adapters`: visualização via React Flow e validação do formato JSON v1.
- `src/ui`: composição, bancada, controles e painel do percurso.
- `tests`: fluxos direto e com loop, falhas de conexão, ida e volta do JSON.

React, TypeScript, Vite, [React Flow](https://github.com/xyflow/xyflow) e [Lucide](https://github.com/lucide-icons/lucide). As dependências mantêm suas próprias licenças. A interface e os dados de demonstração são próprios e não incluem marcas, modelos ou dados privados.

Licença do projeto: MIT. O build inclui o arquivo `THIRD-PARTY-LICENSES.md`.
