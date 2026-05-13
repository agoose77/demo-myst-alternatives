import React from "react";
import yaml from "js-yaml";

import { MyST, DEFAULT_RENDERERS } from "myst-to-react";
import { ThemeProvider, mergeRenderers } from "@myst-theme/providers";

import "./App.css";

const RendererContext = React.createContext(null);

function YamlRenderer(props) {
  const renderer = React.useContext(RendererContext);
  const ast = yaml.load(props.yaml);
  const sourceAST = {
    type: "root",
    children: [
      {
        type: "code",
        value: props.yaml.trim(),
        lang: "yaml",
      },
    ],
  };
  const renderAST = {
    type: "root",
    children: ast,
  };
  return (
    <div className="p-4 shadow-md w-[32rem]">
      <h2 className="tracking-tight text-2xl font-medium ">{props.title}</h2>

      <h3 className="tracking-tight text-md font-semibold">AST</h3>
      <MyST ast={sourceAST} />

      <h3 className="tracking-tight text-md font-semibold">
        Preview ({renderer})
      </h3>
      <MyST ast={renderAST} />
    </div>
  );
}

const RANKED_EXTENSIONS = {
  pdf: [/\.png$/, /\.jpe?g$/],
  web: [/\.gif$/, /\.svg$/, /\.webp$/, /\.png$/, /\.jpe?g$/],
};

function filterAlternatives(child, renderer) {
  switch (child.type) {
    // Keep only supported images
    case "image": {
      const extensions = RANKED_EXTENSIONS[renderer];
      if (extensions.some((pattern) => pattern.test(child.url))) {
        return [false, child];
      } else {
        return [true, null];
      }
    }
    // Keep only branches that aren't filtered
    case "alternatives": {
      const newChildren = [];

      child.children.forEach((c) => {
        const [didFilter, nextChild] = filterAlternatives(c, renderer);
        if (!didFilter) {
          newChildren.push(nextChild);
        }
      });

      const newChild = {
        ...child,
        children: newChildren,
      };
      return [false, newChild];
    }
    default: {
    }
  }

  // Recurse into parent-like node
  if (child.children !== undefined) {
    const newChildren = [];
    let filtered = false;

    child.children.forEach((c) => {
      const [didFilter, nextChild] = filterAlternatives(c, renderer);
      if (!didFilter) {
        newChildren.push(nextChild);
      }
      filtered = filtered || didFilter;
    });

    const newChild = {
      ...child,
      children: newChildren,
    };
    return [filtered, newChild];
  }
  // Directly return value-like node
  else {
    return [false, child];
  }
}

function AlternativesNodeRenderer(props) {
  const renderer = React.useContext(RendererContext);

  const [_, node] = React.useMemo(
    () => filterAlternatives(props.node, renderer),
    [props.node, renderer],
  );

  return <MyST ast={node.children} />;
}

const RENDERERS = mergeRenderers([
  DEFAULT_RENDERERS,
  { alternatives: AlternativesNodeRenderer },
]);

function RendererSelector(props) {
  return (
    <select
      value={props.renderer} // ...force the select's value to match the state variable...
      onChange={(e) => props.setRenderer(e.target.value)} // ... and update the state variable on any change!
    >
      <option value="pdf">PDF</option>
      <option value="web">Web</option>
    </select>
  );
}

function App() {
  const [renderer, setRenderer] = React.useState("pdf");
  return (
    <ThemeProvider renderers={RENDERERS} theme="light">
      <RendererContext.Provider value={renderer}>
        <RendererSelector renderer={renderer} setRenderer={setRenderer} />
        <div className="flex flex-row gap-4  p-4">
          <YamlRenderer
            title="Simple Paragraph"
            yaml={`
  type: alternatives
  children:
  - type: paragraph
    children:
    - type: text
      value: Hello World
      `}
          />
          <YamlRenderer
            title="Two Images"
            yaml={`

  type: alternatives
  children:
  - type: image
    url: http://pngimg.com/uploads/earth/earth_PNG39.png
  - type: image
    url: https://gifdb.com/images/high/earth-spinning-and-rotating-zxmey0cjachu1buc.gif
      `}
          />
          <YamlRenderer
            title="Two Figures"
            yaml={`

  type: alternatives
  children:
  - type: container
    kind: figure
    children:
      - type: image
        url: http://pngimg.com/uploads/earth/earth_PNG39.png
      - type: paragraph
        children:
          - type: text
            value: A PNG of the earth
  
  - type: container
    kind: figure
    children:
      - type: image
        url: >-
          https://gifdb.com/images/high/earth-spinning-and-rotating-zxmey0cjachu1buc.gif
      - type: paragraph
        children:
          - type: text
            value: An animated GIF of the earth    `}
          />
        </div>
      </RendererContext.Provider>
    </ThemeProvider>
  );
}

export default App;
