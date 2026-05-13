import React from "react";
import yaml from "js-yaml";
import classNames from "classnames";

import { MyST, DEFAULT_RENDERERS } from "myst-to-react";
import { ThemeProvider, mergeRenderers } from "@myst-theme/providers";

import "./App.css";

const RendererContext = React.createContext(null);

const UNSUPPORTED = "unsupported";
const NOT_RANKABLE = "not-rankable";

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
    <div className="p-4 shadow-md">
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

function imageWithExt(ext) {
  return (node) => {
    return node.type === "image" && node.url.match(new RegExp(`\.${ext}$`));
  };
}
function nodeOfType(type, attrs = {}) {
  return (node) =>
    node.type === type &&
    Object.entries(attrs).every(([attr, value]) => node[attr] === value);
}

const LEAF_CONTENT_RANKING = {
  pdf: [
    nodeOfType("raw", { lang: "typst" }),
    imageWithExt("pdf"),
    imageWithExt("png"),
    imageWithExt("jpe?g"),
  ],
  web: [
    nodeOfType("anywidget"),
    nodeOfType("html"),
    imageWithExt("gif"),
    imageWithExt("svg"),
    imageWithExt("webp"),
    imageWithExt("png"),
    imageWithExt("jpe?g"),
  ],
};

function filterAlternatives(node, renderer) {
  switch (node.type) {
    // Keep only supported images
    case "image": {
      const matchers = LEAF_CONTENT_RANKING[renderer];
      const index = matchers.findIndex((e) => e(node));
      if (index === -1) {
        return [UNSUPPORTED, null];
      } else {
        return [index, node];
      }
    }
    // Keep only branches that aren't filtered
    case "alternatives": {
      let bestScore = NOT_RANKABLE;
      let bestChild = undefined;

      node.children.forEach((c) => {
        const [index, nextChild] = filterAlternatives(c, renderer);
        // Filtered
        if (index === UNSUPPORTED) {
          return;
        }
        // Winner
        if (
          bestScore === NOT_RANKABLE ||
          (index !== NOT_RANKABLE && index < bestScore)
        ) {
          bestScore = index;
          bestChild = nextChild;
        }
      });

      const newChild = {
        ...node,
        children: [bestChild],
      };
      return [bestScore, newChild];
    }
    default: {
    }
  }

  // Recurse into parent-like node
  if (node.children !== undefined) {
    const newChildren = [];
    let bestScore = NOT_RANKABLE;

    for (const child of node.children) {
      const [childScore, nextChild] = filterAlternatives(child, renderer);

      // If child is unsupported, early-return and propagate
      if (childScore === UNSUPPORTED) {
        return [UNSUPPORTED, node];
      }

      if (
        bestScore === NOT_RANKABLE ||
        (childScore !== NOT_RANKABLE && childScore < bestScore)
      ) {
        bestScore = childScore;
      }
      newChildren.push(nextChild);
    }

    const newChild = {
      ...node,
      children: newChildren,
    };
    return [bestScore, newChild];
  }
  // Directly return value-like node
  else {
    return [NOT_RANKABLE, node];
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
    <div className={classNames("p-2 z-10  bg-white w-full", props.className)}>
      <select
        value={props.renderer} // ...force the select's value to match the state variable...
        onChange={(e) => props.setRenderer(e.target.value)} // ... and update the state variable on any change!
      >
        <option value="pdf">PDF</option>
        <option value="web">Web</option>
      </select>
    </div>
  );
}

function App() {
  const [renderer, setRenderer] = React.useState("pdf");
  return (
    <ThemeProvider renderers={RENDERERS} theme="light">
      <RendererContext.Provider value={renderer}>
        <RendererSelector
          className="sticky top-0"
          renderer={renderer}
          setRenderer={setRenderer}
        />
        <div className="grid grid-cols-3 gap-4 p-4">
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
          <YamlRenderer
            title="HTML and an image"
            yaml={`

  type: alternatives
  children:

  - type: html
    value: |-
      <img src="https://wallpaperaccess.com/full/11104424.jpg" />
      I'm an HTML element, seen on web only

  - type: image
    url: https://wallpaperaccess.com/full/11104424.jpg
`}
          />
          <YamlRenderer
            title="AnyWidget and a figure"
            yaml={`

  type: alternatives
  children:

  - type: anywidget
    esm: https://github.com/jupyter-book/example-js-plugin/releases/download/v1.0.0/plugin.mjs
    model: {}

  - type: image
    url: https://clipart-library.com/2023/Under_Construction_Warning_Sign_PNG_Clipart-839.png
`}
          />
        </div>
      </RendererContext.Provider>
    </ThemeProvider>
  );
}

export default App;
