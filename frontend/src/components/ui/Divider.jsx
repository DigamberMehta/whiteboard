import React from 'react'

/**
 * A small separator line for toolbar sections.
 */
export default function Divider({ horizontal = false }) {
  return horizontal
    ? <div className="w-full h-px bg-slate-700/60 my-1" />
    : <div className="h-6 w-px bg-slate-700/60 mx-1" />
}
