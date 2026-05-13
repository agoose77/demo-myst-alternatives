import { createContext, useContext } from "react";
import yaml from "js-yaml";

import { MyST } from "myst-to-react";

import "./App.css";

const RendererContext = createContext(null);

function YamlRenderer(props) {
  const ast = yaml.load(props.yaml);
  const previewAST = {
    type: "code",
    value: props.yaml,
    lang: "yaml",
  };
  return (
    <div>
      <MyST ast={previewAST} />
      <MyST ast={ast} />
    </div>
  );
}

function App() {
  return (
    <RendererContext value="pdf">
      <YamlRenderer
        yaml={`
        type: root
        children:
        - type: paragraph
          children:
          - type: text
            value: Hello World
      `}
      />
    </RendererContext>
  );
}

export default App;
