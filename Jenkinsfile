pipeline {
  agent any

  tools {
    nodejs 'node24'
    allure 'allure'
  }

  options {
    timeout(time: 20, unit: 'MINUTES')
    timestamps()
  }

  triggers {
    githubPush()
  }

  environment {
    CI = 'true'
  }

  stages {
    stage('Install') {
      steps {
        sh '''
          set -eu
          rm -rf allure-results allure-report playwright-report test-results
          npm ci
          npx playwright install --with-deps firefox
        '''
      }
    }

    stage('Test') {
      environment {
        TEST_CREDS = credentials('e2e-test-user')
      }
      steps {
        sh '''
          set -eu
          export TEST_USER_NAME="$TEST_CREDS_USR"
          export TEST_PASSWORD="$TEST_CREDS_PSW"
          npm run test:make-apt
        '''
      }
      post {
        always {
          allure includeProperties: false,
                 jdk: '',
                 results: [[path: 'allure-results']],
                 reportBuildPolicy: 'ALWAYS'
          archiveArtifacts artifacts: 'playwright-report/**, test-results/**, allure-results/**',
                           allowEmptyArchive: true
        }
      }
    }
  }
}
