import { App } from 'aws-cdk-lib';
import { CourseRegistrationStack } from './stack';

new CourseRegistrationStack(new App(), 'CourseRegistration');
