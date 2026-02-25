import React from 'react'
import { TOOLS } from '../../constants/tools'
import IconButton from '../ui/IconButton'
import Divider from '../ui/Divider'

const toolIcons = {
  [TOOLS.SELECT]:   <SelectIcon />,
  [TOOLS.PEN]:      <PenIcon />,
  [TOOLS.ERASER]:   <EraserIcon />,
  [TOOLS.LINE]:     <LineIcon />,
  [TOOLS.RECT]:     <RectIcon />,
  [TOOLS.CIRCLE]:   <CircleIcon />,
  [TOOLS.TRIANGLE]: <TriangleIcon />,
  [TOOLS.ARROW]:    <ArrowIcon />,
  [TOOLS.TEXT]:     <TextIcon />,
  [TOOLS.STICKER]:  <StickerIcon />,
}

const toolLabels = {
  [TOOLS.SELECT]:   'Select',
  [TOOLS.PEN]:      'Pen (P)',
  [TOOLS.ERASER]:   'Eraser (E)',
  [TOOLS.LINE]:     'Line',
  [TOOLS.RECT]:     'Rectangle',
  [TOOLS.CIRCLE]:   'Ellipse',
  [TOOLS.TRIANGLE]: 'Triangle',
  [TOOLS.ARROW]:    'Arrow',
  [TOOLS.TEXT]:     'Text (T)',
  [TOOLS.STICKER]:  'Sticker',
}

const toolGroups = [
  [TOOLS.SELECT, TOOLS.PEN, TOOLS.ERASER],
  [TOOLS.LINE, TOOLS.RECT, TOOLS.CIRCLE, TOOLS.TRIANGLE, TOOLS.ARROW],
  [TOOLS.TEXT, TOOLS.STICKER],
]

export default function ToolPicker({ activeTool, onToolChange }) {
  return (
    <div className="flex flex-col items-center gap-1">
      {toolGroups.map((group, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && <Divider horizontal />}
          {group.map(tool => (
            <IconButton
              key={tool}
              icon={toolIcons[tool]}
              label={toolLabels[tool]}
              active={activeTool === tool}
              onClick={() => onToolChange(tool)}
            />
          ))}
        </React.Fragment>
      ))}
    </div>
  )
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────
function SelectIcon()   { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3l14 9-7 1-3 7L5 3z"/></svg> }
function PenIcon()      { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg> }
function EraserIcon()   { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 20H7L3 16l10-10 7 7z"/><path d="M6 17l2-2"/></svg> }
function LineIcon()     { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="5" y1="19" x2="19" y2="5"/></svg> }
function RectIcon()     { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/></svg> }
function CircleIcon()   { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/></svg> }
function TriangleIcon() { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l10 18H2L12 2z"/></svg> }
function ArrowIcon()    { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="19" x2="19" y2="5"/><polyline points="9 5 19 5 19 15"/></svg> }
function TextIcon()     { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg> }
function StickerIcon()  { return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/><path d="M12 12c2.76 0 5-2.24 5-5H7c0 2.76 2.24 5 5 5z"/><path d="M7 12c0 2.76 2.24 5 5 5"/></svg> }
