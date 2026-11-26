export function erzeugeUndoSpeicher(opts={}){
  const stapel = [];
  const onChange = opts.onChange;
  function melde(){ onChange?.(stapel.length); }
  melde();
  return {
    aufzeichnen(wiederherstellen){ stapel.push(wiederherstellen); melde(); },
    kannRueckgaengig: () => stapel.length>0,
    rueckgaengig(){
      const wiederherstellen = stapel.pop();
      if(!wiederherstellen) return false;
      wiederherstellen(); melde();
      return true;
    },
    leeren(){ if(stapel.length===0) return; stapel.length=0; melde(); },
    ersetzeLetzten(wiederherstellen){
      if(stapel.length>0) stapel.pop();
      stapel.push(wiederherstellen); melde();
    },
  };
}
