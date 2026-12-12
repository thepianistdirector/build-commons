import { expect, it } from 'vitest';
import { copyrightHeaderDetector } from '../../src/detectors/copyright-header.js';
import { expectDetectorContract, spanOf } from './helpers.js';

it('marks complete ownership lines without consuming line separators', () => {
  expect(copyrightHeaderDetector).toMatchObject({
    id: 'copyright-header', category: 'copyrightHeadersRedacted'
  });
  const lines = [
    '# Authors: Example Canary',
    '// (c) 2024 Example Canary Corp',
    '__author__ = "Example Canary"',
    '// Copyright (c) 2024 Example Canary Corp',
    '  # © 2023 Example Canary Corp',
    ' * @author Example Canary',
    '/* Author: Example Canary */',
    '# Maintainer: Example Canary',
    '// SPDX-FileCopyrightText: 2025 Example Canary Corp',
    'Copyright 2026 Example Canary Corp',
    '/** @AUTHOR Example Canary */',
    '  // copyright (C) Example Canary  ',
    '-- Copyright © Example Canary'
  ];
  const text = '/**\r\n * @author Example Canary\r\n */\n# Maintainer: Example Canary';
  expectDetectorContract(copyrightHeaderDetector, {
    positive: [
      ...lines.map(text => ({ text, spans: [spanOf(text, text)] })),
      { text, spans: [spanOf(text, ' * @author Example Canary'), spanOf(text, '# Maintainer: Example Canary')] }
    ],
    negative: [
      'Check the copyright before copying.', 'copyrightYear = 2024', 'SPDX-License-Identifier: MIT',
      '// SPDX-License-Identifier: MIT', '# copyright law varies', 'authorName: none',
      '/* no author: unknown */', '// @authoritative', '   ', ''
    ]
  });
});
