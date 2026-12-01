module.exports = {
    rootDir: __dirname,

    testEnvironment: "node",

    testMatch: [
        "<rootDir>/sandbox/tests/**/*.e2e.test.ts",
    ],

    transform: {
        "^.+\\.[jt]sx?$": [
            "babel-jest",
            {
                babelrc: false,
                configFile: false,
                presets: [
                    [
                        "@babel/preset-env",
                        {
                            targets: {
                                node: "current",
                            },
                            modules: "commonjs",
                        },
                    ],
                    "@babel/preset-typescript",
                ],
            },
        ],
    },

    setupFiles: [
        "<rootDir>/sandbox/setupProductionE2EEnv.cjs",
    ],

    testPathIgnorePatterns: [
        "/node_modules/",
    ],

    testTimeout: 120000,

    clearMocks: true,

    maxWorkers: 1,

    reporters: [
        "default",
        [
            "jest-junit",
            {
                outputDirectory: "test-reports",
                outputName: "production-e2e-junit.xml",
                suiteName: "BantuanKu Production E2E Tests",
            },
        ],
    ],
};
