import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
export default function Editor({
  value,
  locked,
  change,
}: {
  value: string;
  locked: boolean;
  change: (v: string) => void;
}) {
  return (
    <CodeMirror
      minHeight="280px"
      value={value}
      extensions={[python()]}
      theme={oneDark}
      editable={!locked}
      onChange={change}
      basicSetup={{ foldGutter: false, highlightActiveLine: true }}
    />
  );
}
