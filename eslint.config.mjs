import nextVitals from 'eslint-config-next/core-web-vitals';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const eslintConfig = [
  ...nextVitals,
  {
    rules: {
      // Static exports remove replaceable RSC payloads (scripts/clean-faq-rsc.js),
      // so internal navigation uses native anchors rather than next/link.
      '@next/next/no-html-link-for-pages': 'off',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'next/link',
              message:
                'Use native <a> tags for static-export navigation; scripts/clean-faq-rsc.js removes RSC payloads.'
            },
            {
              name: 'next/navigation',
              importNames: ['useRouter'],
              message:
                'Use native document navigation or history.replaceState instead of useRouter; scripts/clean-faq-rsc.js removes RSC payloads.'
            }
          ]
        }
      ],
      'jsx-a11y/alt-text': 'error',
      'react-hooks/immutability': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'warn'
    }
  },
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      'tsconfig.tsbuildinfo'
    ]
  }
];

export default eslintConfig;
