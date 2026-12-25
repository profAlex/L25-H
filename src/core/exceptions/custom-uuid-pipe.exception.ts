import { DomainException, Extension } from './domain-exceptions';
import { ParseUUIDPipe } from '@nestjs/common';
import { DomainExceptionCode } from './domain-exception-codes';


// ниже - фабрика экземпляра ParseUUIDPipe с подменой ошибки валидации на DomainException.
//
// нужен для того чтобы перехватить провал встроенного ParseUUIDPipe, который проверяет
// соблюдение формата UUID в @Param(...).

// аргумент `field` позволяет переиспользовать фабрику для разных URL-параметров
// (по умолчанию 'id', а для проверки :blogId можно передать 'blogId' в соответствующем
//  хендлере).

// Порядок выполнения при запросе:
// 1. @Param(...) выдирает из распарсенного экспрессом объекта req.params значение id
// 2. Nest PipesConsumer вызывает встроенный `ParseUUIDPipe.transform(value, metadata)`
// *    для значения параметра из req.params.
// * 3a. Если UUID валиден -> значение пробрасывается в метод контроллера / CommandBus.
// * 3b. Если UUID невалиден -> внутри `transform()` срабатывает `exceptionFactory`.
// * 4. `exceptionFactory` выбрасывает `DomainException(ValidationError)` вместо
// *    стандартного `BadRequestException` (иначе запрос ушёл бы в AllHttpExceptionsFilter
// *    с форматом { timestamp, path, message, extensions, code }).
// * 5. `DomainHttpExceptionsFilter` (@Catch(DomainException)) перехватывает исключение,
// *    мапит `ValidationError` -> 400 Bad Request и отдаёт единый контракт
//    `{ errorsMessages: [{ field, message }] }`.

export const createUuidPipe = (field = 'id') =>
    new ParseUUIDPipe({
        exceptionFactory: () =>
            new DomainException({
                code: DomainExceptionCode.ValidationError,
                message: 'Validation failed',
                extensions: [new Extension('Validation failed (uuid is expected)', field)],
            }),
    });