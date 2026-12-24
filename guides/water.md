# Water: aquifers, wells, ice

- `df_look` warns about exposed aquifer tiles and gives their coordinates. Leave them intact until a water-control plan is ready; the readout never identifies hidden aquifers.
- Crossing a LIGHT aquifer layer with the stair shaft (`df_cmd aquifer list` shows light/heavy per level): dig the shaft
  through that level only, plus a one-tile ring around it (`dig`), then build walls (`Cw`, logs are fine) on the whole ring
  so no open tile touches aquifer soil. Build the four ring corners FIRST: once the sides are walled, a corner touches the
  shaft only diagonally and builders cannot reach it. "Digging designation cancelled: damp stone" is a one-time warning;
  designate the same tiles again to confirm. Water on a floor makes the neighbouring rock "damp" and silently cancels
  digs next to it, so seal before digging rooms below. `df_look` reports the ring as sealed once it is closed.
- A hospital needs a well (`df_build key=l` over an open tile with water below). Pond water is stagnant and infects wounds:
  pump it (`Msu` etc.) into a cistern that never held stagnant water, or tap an aquifer. Put a diagonal corner in the
  tunnel so pressure can't flood the room, and pump in short waits until the cistern is about 5 deep.
- `df_look` warns about exposed frozen water and flooded stockpile/building tiles.
  Never tunnel into pond ice: spring thaw can flood an adjacent room. Hidden terrain
  remains hidden. Water glyphs take precedence over stockpile symbols.
